import hashlib
from typing import BinaryIO

DEFAULT_CHUNK_SIZE = 65536  # 64 KiB


def compute_sha256_from_stream(
    file_stream: BinaryIO,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
) -> str:
    """Compute the hex-encoded SHA-256 digest of a binary stream using chunked reads."""
    hasher = hashlib.sha256()
    while chunk := file_stream.read(chunk_size):
        hasher.update(chunk)
    return hasher.hexdigest()


def compute_sha256_from_bytes(data: bytes) -> str:
    """Compute the hex-encoded SHA-256 digest of an in-memory bytes payload."""
    return hashlib.sha256(data).hexdigest()
