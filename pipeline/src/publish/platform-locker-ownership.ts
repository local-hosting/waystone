import {
  currentActiveWriterGrantForActor,
  ledgerRowUsesItemSubchainEpoch,
  type LedgerEntryEnvelope,
} from '@trustbase/ledger';
import type { Locker } from '@trustbase/sdk';

function ownerChainRows(entries: LedgerEntryEnvelope[]): LedgerEntryEnvelope[] {
  return entries.filter((entry) => !ledgerRowUsesItemSubchainEpoch(entry));
}

/** True when the active Trustbase user may append item rows on this locker ledger. */
export function operatorCanAppendPlatformLockerItems(
  locker: Locker,
  operatorDid: string
): boolean {
  const ledger = locker.ledger as { entries?: LedgerEntryEnvelope[] } | undefined;
  const entries = ledger?.entries ?? [];
  const ownerRows = ownerChainRows(entries);
  if (ownerRows.length === 0) {
    return true;
  }
  return currentActiveWriterGrantForActor(ownerRows, operatorDid) != null;
}
