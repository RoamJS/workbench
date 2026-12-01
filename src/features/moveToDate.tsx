import React, { useCallback, useMemo, useRef, useState } from "react";
import { Button, Classes, Dialog, InputGroup } from "@blueprintjs/core";
import renderOverlay, {
  RoamOverlayProps,
} from "roamjs-components/util/renderOverlay";
import { parse as parseNlp } from "roamjs-components/date/parseNlpDate";
import { render as renderToast } from "roamjs-components/components/Toast";
import getPageUidByPageTitle from "roamjs-components/queries/getPageUidByPageTitle";
import getPageUidByBlockUid from "roamjs-components/queries/getPageUidByBlockUid";
import getOrderByBlockUid from "roamjs-components/queries/getOrderByBlockUid";
import getParentUidByBlockUid from "roamjs-components/queries/getParentUidByBlockUid";
import createPage from "roamjs-components/writes/createPage";
import createBlock from "roamjs-components/writes/createBlock";
import { describeMoveDate, resolveMoveDate } from "./moveToDateModel";

// Unlike parseNlpDate, this returns null instead of today when nothing parses.
const nlp = (text: string, ref: Date) => parseNlp(text, ref)[0]?.start.date() || null;

/**
 * Move blocks, in order, to the top of the daily note for `date`, leaving a
 * block reference where each one was. Blocks already on that page get no ref.
 */
export const moveBlocksToDate = async ({
  uids,
  date,
}: {
  uids: string[];
  date: Date;
}) => {
  const title = window.roamAlphaAPI.util.dateToPageTitle(date);
  const pageUid = getPageUidByPageTitle(title) || (await createPage({ title }));
  for (const [order, uid] of uids.entries()) {
    if (getPageUidByBlockUid(uid) !== pageUid) {
      await createBlock({
        parentUid: getParentUidByBlockUid(uid),
        order: getOrderByBlockUid(uid),
        node: { text: `((${uid}))` },
      });
    }
    await window.roamAlphaAPI.moveBlock({
      location: { "parent-uid": pageUid, order },
      block: { uid },
    });
  }
  return title;
};

const MoveToDateDialog = ({
  onClose,
  uids,
}: RoamOverlayProps<{ uids: string[] }>) => {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const date = useMemo(() => resolveMoveDate({ input: value, nlp }), [value]);

  const submit = useCallback(() => {
    if (!date || loading) return;
    setLoading(true);
    moveBlocksToDate({ uids, date })
      .then((title) => {
        onClose();
        renderToast({
          id: "workbench-move-to-date",
          content: `Moved to ${title}`,
          timeout: 3000,
        });
      })
      .catch((e: Error) => {
        setLoading(false);
        renderToast({
          id: "workbench-warning",
          content: `Failed to move: ${e.message}`,
          intent: "danger",
        });
      });
  }, [date, loading, uids, onClose]);

  return (
    <Dialog
      isOpen={true}
      onClose={onClose}
      title={`Move ${uids.length > 1 ? `${uids.length} blocks` : "block"} to the top of`}
      autoFocus={false}
      enforceFocus={false}
      // Roam can put focus back on the block after the command palette closes,
      // so focus the input again once the dialog has finished opening.
      onOpened={() => inputRef.current?.focus()}
      style={{ width: 400 }}
    >
      <div className={Classes.DIALOG_BODY}>
        <InputGroup
          autoFocus
          inputRef={inputRef}
          placeholder="tomorrow, dec 10, +10, next friday"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.stopPropagation();
              submit();
            }
          }}
        />
        <div
          className={date ? Classes.TEXT_MUTED : undefined}
          style={{ marginTop: 8, minHeight: 20, color: date ? undefined : "#c23030" }}
        >
          {date
            ? `${window.roamAlphaAPI.util.dateToPageTitle(date)} · ${describeMoveDate(date)}`
            : "Can't read that date"}
        </div>
      </div>
      <div className={Classes.DIALOG_FOOTER}>
        <div className={Classes.DIALOG_FOOTER_ACTIONS}>
          <Button text="Cancel" onClick={onClose} />
          <Button
            text="Move"
            intent="primary"
            disabled={!date}
            loading={loading}
            onClick={submit}
          />
        </div>
      </div>
    </Dialog>
  );
};

export const promptMoveToDate = (uids: string[]) => {
  if (!uids.length) {
    renderToast({
      content: "No blocks selected",
      intent: "warning",
      id: "workbench-warning",
    });
    return;
  }
  // Leave edit mode so the block's latest text is saved before it moves.
  (document.activeElement as HTMLElement | null)?.blur?.();
  renderOverlay({
    id: "workbench-move-to-date",
    Overlay: MoveToDateDialog,
    props: { uids },
  });
};
