/** Capture exact file transitions around successful mutation tools. */
import type { Context } from '@deepseek-ai/cordis';
import type { ContentBlock } from '@deepseek-ai/dsh-llm';
import type { ToolExecution, ToolExecutionSuccess } from '@deepseek-ai/dsh-tools';
import type { PresentedFileChange } from './ptc-marker.ts';
interface CapturedResult {
    readonly files: readonly PresentedFileChange[];
    readonly turn: number;
    readonly step: number;
    readonly rootCallId: string;
    readonly subCallId: string;
}
export interface NestedReviewEvidence {
    readonly execution: Readonly<ToolExecution>;
    readonly result: Readonly<ToolExecutionSuccess>;
    readonly snapshot: CapturedResult | undefined;
}
export type ReadNestedReview = (content: readonly ContentBlock[]) => NestedReviewEvidence | undefined;
/** Register snapshot capture and expose local nested results to the PTC log adapter. */
export declare function registerFileLifecycleCapture(ctx: Context): ReadNestedReview;
export {};
//# sourceMappingURL=file-lifecycle-capture.d.ts.map