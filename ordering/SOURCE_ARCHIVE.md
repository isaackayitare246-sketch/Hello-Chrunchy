# Source-preservation branch note

The development branch stores large source files as numbered UTF-8 fragments because the connected GitHub file-write interface limits individual uploads. The fragments are an exact archival copy, not a deployable site.

From the repository root, run `python3 ordering/restore_source.py` to reconstruct the source paths. The script checks SHA-256 for each reconstructed file. After restoring, run the tests from `ordering/`. Nothing in this branch deploys or enables public ordering.
