import json
import sqlite3
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from worker import (
    HERMES_ENABLED_TOOLSETS, REQUIRED_FIELDS, build_receipt, claim_job, open_store, persist_receipt,
    validate_dispatch, verify_signature, _signature,
)


def envelope():
    now = datetime.now(timezone.utc)
    return {
        "schemaVersion": 1,
        "jobId": "job-1",
        "taskId": "task-1",
        "missionId": "mission-1",
        "receiptNonce": "nonce-1",
        "action": "summarize",
        "objective": "Summarize the supplied text",
        "context": {"text": "sample"},
        "issuedAt": (now - timedelta(seconds=1)).isoformat(),
        "expiresAt": (now + timedelta(minutes=2)).isoformat(),
        "idempotencyKey": "idem-1",
    }


class WorkerContractTests(unittest.TestCase):
    def test_hermes_worker_starts_with_no_toolsets_enabled(self):
        # Tenant summaries are text-only; Hermes must not inherit a broad toolset.
        self.assertEqual(HERMES_ENABLED_TOOLSETS, [])

    def test_valid_dispatch_is_accepted(self):
        self.assertEqual(validate_dispatch(envelope())["taskId"], "task-1")

    def test_receipt_is_bound_to_task_and_mission(self):
        dispatch = envelope()
        started = datetime(2026, 11, 29, 10, 0, tzinfo=timezone.utc)
        completed = started + timedelta(seconds=5)
        receipt = build_receipt(dispatch, "succeeded", started, completed, "summary", None)
        self.assertEqual(receipt["taskId"], dispatch["taskId"])
        self.assertEqual(receipt["missionId"], dispatch["missionId"])
        self.assertEqual(receipt["nonce"], dispatch["receiptNonce"])

    def test_receipt_builder_rejects_completion_before_start(self):
        started = datetime(2026, 11, 29, 10, 0, tzinfo=timezone.utc)
        with self.assertRaises(ValueError):
            build_receipt(envelope(), "succeeded", started, started - timedelta(seconds=1), "summary", None)

    def test_unknown_or_missing_fields_are_rejected(self):
        value = envelope()
        value["callbackUrl"] = "https://attacker.invalid"
        with self.assertRaises(ValueError):
            validate_dispatch(value)
        value = envelope()
        del value["missionId"]
        with self.assertRaises(ValueError):
            validate_dispatch(value)

    def test_expired_dispatch_is_rejected(self):
        value = envelope()
        value["expiresAt"] = (datetime.now(timezone.utc) - timedelta(seconds=1)).isoformat()
        with self.assertRaises(ValueError):
            validate_dispatch(value)

    def test_unsupported_action_is_rejected(self):
        value = envelope()
        value["action"] = "shell"
        with self.assertRaises(ValueError):
            validate_dispatch(value)

    def test_oversized_context_is_rejected(self):
        value = envelope()
        value["context"] = {"data": "x" * 20000}
        with self.assertRaises(ValueError):
            validate_dispatch(value)

    def test_hmac_is_bound_to_exact_bytes(self):
        raw = json.dumps(envelope(), separators=(",", ":")).encode()
        signature = _signature("secret", raw)
        self.assertTrue(verify_signature("secret", raw, signature))
        self.assertFalse(verify_signature("secret", raw + b" ", signature))
        self.assertFalse(verify_signature("other", raw, signature))

    def test_job_claim_is_idempotent(self):
        with tempfile.TemporaryDirectory() as directory:
            db = open_store(str(Path(directory) / "jobs.sqlite3"))
            value = envelope()
            self.assertEqual(claim_job(db, value)[0], "claimed")
            status, receipt = claim_job(db, value)
            self.assertEqual(status, "running")
            self.assertIsNone(receipt)
            db.close()

    def test_idempotency_key_cannot_be_rebound_to_another_task(self):
        with tempfile.TemporaryDirectory() as directory:
            db = open_store(str(Path(directory) / "jobs.sqlite3"))
            value = envelope()
            claim_job(db, value)
            conflicting = envelope()
            conflicting["taskId"] = "task-attacker"
            with self.assertRaises(ValueError):
                claim_job(db, conflicting)
            db.close()

    def test_terminal_receipt_is_saved_before_replay(self):
        with tempfile.TemporaryDirectory() as directory:
            db = open_store(str(Path(directory) / "jobs.sqlite3"))
            value = envelope()
            claim_job(db, value)
            body = b'{"taskId":"task-1","status":"succeeded"}'
            persist_receipt(db, value["jobId"], body, "succeeded")
            status, saved = claim_job(db, value)
            self.assertEqual(status, "succeeded")
            self.assertEqual(saved, body)
            db.close()


if __name__ == "__main__":
    unittest.main()
