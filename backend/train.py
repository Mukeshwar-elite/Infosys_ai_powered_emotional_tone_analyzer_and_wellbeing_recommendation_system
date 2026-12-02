import json
import argparse
from collections import Counter

import numpy as np
import torch
import torch.nn as nn

from datasets import load_dataset, DatasetDict
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer,
    DataCollatorWithPadding,
)

from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    multilabel_confusion_matrix,
)

from app.config import LABELS, MODEL_NAME, MODEL_DIR, METRICS_PATH


DATASET_ID = "SetFit/go_emotions"
MAX_LENGTH = 160
DEFAULT_THRESHOLD = 0.50


def sigmoid(logits):
    logits = np.clip(logits, -30, 30)
    return 1.0 / (1.0 + np.exp(-logits))


def get_targets(dataset_split, labels):
    """Read the eight named binary label columns without dropping any rows."""
    missing = [label for label in labels if label not in dataset_split.column_names]
    if missing:
        raise ValueError(
            f"Dataset is missing label columns: {missing}\n"
            f"Available columns: {dataset_split.column_names}"
        )

    targets = np.asarray(
        [[int(example[label]) for label in labels] for example in dataset_split],
        dtype=np.float32,
    )
    return targets


def make_class_weights(targets):
    """Moderate positive-class weighting for imbalanced multi-label targets."""
    positives = targets.sum(axis=0)
    negatives = len(targets) - positives

    # Square root is deliberately used to avoid extreme weights for rare classes.
    weights = np.sqrt((negatives + 1.0) / (positives + 1.0))
    return np.clip(weights, 1.0, 8.0).astype(np.float32)


class WeightedBCETrainer(Trainer):
    def __init__(self, *args, positive_weights=None, **kwargs):
        super().__init__(*args, **kwargs)
        self.positive_weights = (
            torch.tensor(positive_weights, dtype=torch.float32)
            if positive_weights is not None
            else None
        )

    def compute_loss(self, model, inputs, return_outputs=False, num_items_in_batch=None):
        labels = inputs.pop("labels").float()
        outputs = model(**inputs)
        logits = outputs.logits

        pos_weight = None
        if self.positive_weights is not None:
            pos_weight = self.positive_weights.to(
                device=logits.device,
                dtype=logits.dtype,
            )

        loss = nn.BCEWithLogitsLoss(pos_weight=pos_weight)(
            logits,
            labels.to(logits.dtype),
        )

        return (loss, outputs) if return_outputs else loss


def metrics_for_eval(eval_prediction):
    logits = eval_prediction.predictions
    if isinstance(logits, tuple):
        logits = logits[0]

    probabilities = sigmoid(logits)
    true_labels = eval_prediction.label_ids.astype(int)
    predicted_labels = (probabilities >= DEFAULT_THRESHOLD).astype(int)

    precision, recall, f1, _ = precision_recall_fscore_support(
        true_labels,
        predicted_labels,
        average="macro",
        zero_division=0,
    )

    return {
        "accuracy": float(accuracy_score(true_labels, predicted_labels)),
        "precision_macro": float(precision),
        "recall_macro": float(recall),
        "f1_macro": float(f1),
    }


def tune_thresholds(validation_probabilities, validation_targets):
    """Choose one threshold per emotion using validation data only."""
    thresholds = []

    for label_index in range(validation_targets.shape[1]):
        best_threshold = DEFAULT_THRESHOLD
        best_f1 = -1.0

        for threshold in np.arange(0.10, 0.91, 0.01):
            predictions = (
                validation_probabilities[:, label_index] >= threshold
            ).astype(int)

            _, _, score, _ = precision_recall_fscore_support(
                validation_targets[:, label_index],
                predictions,
                average="binary",
                zero_division=0,
            )

            if score > best_f1:
                best_f1 = float(score)
                best_threshold = float(threshold)

        thresholds.append(best_threshold)

    return np.asarray(thresholds, dtype=np.float32)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--quick",
        action="store_true",
        help="Train on a smaller subset for a functionality check only.",
    )
    args = parser.parse_args()

    print(f"Loading dataset: {DATASET_ID}")
    dataset = load_dataset(DATASET_ID)

    required_splits = ["train", "validation", "test"]
    for split in required_splits:
        if split not in dataset:
            raise ValueError(
                f"Expected a '{split}' split. Available splits: {list(dataset.keys())}"
            )

    print("Dataset columns:", dataset["train"].column_names)
    print("Emotion labels:", LABELS)

    # IMPORTANT:
    # Keep all examples. Rows with no selected target emotions are valid
    # negative examples and must not be discarded.
    target_arrays = {
        split: get_targets(dataset[split], LABELS)
        for split in required_splits
    }

    for split in required_splits:
        print(
            f"{split}: {len(dataset[split])} examples | "
            f"positive counts: "
            f"{dict(zip(LABELS, target_arrays[split].sum(axis=0).astype(int)))}"
        )

    if args.quick:
        limits = {"train": 5000, "validation": 1000, "test": 1000}
        selected = {}
        for split in required_splits:
            count = min(limits[split], len(dataset[split]))
            selected[split] = dataset[split].shuffle(seed=42).select(range(count))
            target_arrays[split] = get_targets(selected[split], LABELS)
        dataset = DatasetDict(selected)

    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

    # Use a straightforward mapping function so labels remain in config.LABELS order.
    def tokenize_batch(batch):
        encoded = tokenizer(
            batch["text"],
            truncation=True,
            max_length=MAX_LENGTH,
        )
        encoded["labels"] = [
            [float(batch[label][row]) for label in LABELS]
            for row in range(len(batch["text"]))
        ]
        return encoded

    tokenized = DatasetDict()
    for split in required_splits:
        tokenized[split] = dataset[split].map(
            tokenize_batch,
            batched=True,
            remove_columns=dataset[split].column_names,
        )
        tokenized[split].set_format("torch")

    positive_weights = make_class_weights(target_arrays["train"])
    print(
        "Positive class weights:",
        dict(zip(LABELS, np.round(positive_weights, 3).tolist())),
    )

    id2label = {index: label for index, label in enumerate(LABELS)}
    label2id = {label: index for index, label in enumerate(LABELS)}

    print(f"Loading DistilBERT model: {MODEL_NAME}")
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=len(LABELS),
        problem_type="multi_label_classification",
        id2label=id2label,
        label2id=label2id,
        ignore_mismatched_sizes=True,
    )

    epochs = 1 if args.quick else 5

    training_args = TrainingArguments(
        output_dir=str(MODEL_DIR.parent / "checkpoints"),
        num_train_epochs=epochs,
        learning_rate=2e-5,
        per_device_train_batch_size=8,
        per_device_eval_batch_size=16,
        weight_decay=0.01,
        warmup_ratio=0.10,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="f1_macro",
        greater_is_better=True,
        logging_steps=100,
        save_total_limit=2,
        report_to="none",
        fp16=torch.cuda.is_available(),
    )

    trainer = WeightedBCETrainer(
        model=model,
        args=training_args,
        train_dataset=tokenized["train"],
        eval_dataset=tokenized["validation"],
        processing_class=tokenizer,
        data_collator=DataCollatorWithPadding(tokenizer),
        compute_metrics=metrics_for_eval,
        positive_weights=positive_weights,
    )

    print("\nStarting DistilBERT training...")
    trainer.train()

    # Save the best checkpoint selected using validation macro F1.
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    trainer.save_model(str(MODEL_DIR))
    tokenizer.save_pretrained(str(MODEL_DIR))

    print("\nPredicting validation split to tune emotion thresholds...")
    validation_output = trainer.predict(tokenized["validation"])
    validation_logits = validation_output.predictions
    if isinstance(validation_logits, tuple):
        validation_logits = validation_logits[0]

    validation_probabilities = sigmoid(validation_logits)
    validation_targets = validation_output.label_ids.astype(int)

    thresholds = tune_thresholds(
        validation_probabilities,
        validation_targets,
    )

    print("\nValidation-tuned thresholds:")
    for label, threshold in zip(LABELS, thresholds):
        print(f"  {label}: {threshold:.2f}")

    print("\nEvaluating held-out test split...")
    test_output = trainer.predict(tokenized["test"])
    test_logits = test_output.predictions
    if isinstance(test_logits, tuple):
        test_logits = test_logits[0]

    test_probabilities = sigmoid(test_logits)
    y_true = test_output.label_ids.astype(int)
    y_pred = (
        test_probabilities >= thresholds.reshape(1, -1)
    ).astype(int)

    precision, recall, macro_f1, _ = precision_recall_fscore_support(
        y_true,
        y_pred,
        average="macro",
        zero_division=0,
    )

    report = classification_report(
        y_true,
        y_pred,
        labels=list(range(len(LABELS))),
        target_names=LABELS,
        output_dict=True,
        zero_division=0,
    )

    confusion_matrices = multilabel_confusion_matrix(
        y_true,
        y_pred,
        labels=list(range(len(LABELS))),
    ).tolist()

    result = {
        "dataset": DATASET_ID,
        "model": MODEL_NAME,
        "labels": LABELS,
        "thresholds": {
            label: float(threshold)
            for label, threshold in zip(LABELS, thresholds)
        },
        "threshold": float(DEFAULT_THRESHOLD),
        "split_sizes": {
            split: len(dataset[split])
            for split in required_splits
        },
        "test": {
            "accuracy": float(accuracy_score(y_true, y_pred)),
            "precision_macro": float(precision),
            "recall_macro": float(recall),
            "f1_macro": float(macro_f1),
        },
        "classification_report": report,
        "confusion_matrices": confusion_matrices,
        "training_mode": (
            "quick subset - functionality check"
            if args.quick
            else "full predefined GoEmotions splits"
        ),
        "class_weights": {
            label: float(weight)
            for label, weight in zip(LABELS, positive_weights)
        },
        "note": (
            "Multi-label DistilBERT evaluation on the held-out test split. "
            "Per-emotion thresholds were selected using validation data only. "
            "Exact-match accuracy requires every predicted label for a sample "
            "to match its target labels."
        ),
    }

    METRICS_PATH.parent.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.write_text(
        json.dumps(result, indent=2),
        encoding="utf-8",
    )

    print("\n========== FINAL TEST RESULTS ==========")
    print(f"Exact-match accuracy: {result['test']['accuracy']:.4f}")
    print(f"Macro precision:      {result['test']['precision_macro']:.4f}")
    print(f"Macro recall:         {result['test']['recall_macro']:.4f}")
    print(f"Macro F1:             {result['test']['f1_macro']:.4f}")

    print("\nPer-emotion classification report:")
    for label in LABELS:
        item = report[label]
        print(
            f"{label:10s} "
            f"P={item['precision']:.3f} "
            f"R={item['recall']:.3f} "
            f"F1={item['f1-score']:.3f} "
            f"support={int(item['support'])}"
        )

    print("\nSaved model to:", MODEL_DIR)
    print("Saved evaluation to:", METRICS_PATH)
    print(
        "\nIMPORTANT: Ensure app/model_service.py reads the per-label "
        "thresholds from evaluation.json. Otherwise inference may still "
        "use a fixed threshold and default every result to neutral."
    )


if __name__ == "__main__":
    main()
