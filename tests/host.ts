import { randomUUID } from 'node:crypto'
import { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import {
  mountAgentLoopTestDependencies,
  mountAgentLoopTestHarness,
} from '@deepseek-ai/dsh-agent-loop-testkit'
import LocalFileSystem from '@deepseek-ai/dsh-fs-local'
import { ToolCallId } from '@deepseek-ai/dsh-llm'
import {
  PtcRuntime,
  type PtcRunRequest,
  type PtcRunResult,
  type PtcRunSpec,
} from '@deepseek-ai/dsh-ptc-runtime'
import { SessionId } from '@deepseek-ai/dsh-session'
import * as FileTools from '@deepseek-ai/dsh-tool-fs'
import * as FileReview from '../src/index.ts'

/** Use the actual PTC registry/pipeline with a deterministic worker substitute. */
class PatchBindingRuntime extends PtcRuntime {
  readonly language = 'typescript'
  readonly isolation = 'test-fixture'

  resolve(request: PtcRunRequest): PtcRunSpec {
    return { ...request, cwd: request.cwd ?? '', timeoutMs: request.timeoutMs ?? null }
  }

  async run(spec: PtcRunSpec): Promise<PtcRunResult> {
    const patch = spec.bindings.find(({ global }) => global === 'tools')?.functions.apply_patch
    if (patch === undefined) throw new Error('PTC test runtime has no apply_patch binding')
    await patch({ input: spec.program })
    return { output: [] }
  }
}

/** 使用实际的 Session、Agent 和文件工具执行测试。 */
export async function createHost(
  cwd: string,
  mode: 'native' | 'ptc' = 'native',
): Promise<{ ctx: Context; agent: Agent }> {
  const ctx = new Context()
  await ctx.plugin(LocalFileSystem, { cwd }).await()
  if (mode === 'ptc') await ctx.plugin(PatchBindingRuntime).await()
  await mountAgentLoopTestDependencies(ctx, { workingDirectory: true, tools: { mode } })
  const harness = await mountAgentLoopTestHarness(ctx)
  await ctx.plugin(FileTools).await()
  await ctx.plugin(FileReview).await()
  const agent = await harness.create(SessionId(randomUUID()), {}, { cwd })
  return { ctx, agent }
}

/** 通过新版根注册表记录真实的工具调用和执行结果。 */
export async function executeTool(
  ctx: Context,
  agent: Agent,
  name: string,
  args: Record<string, unknown>,
) {
  const callId = ToolCallId(randomUUID())
  const batch = await ctx.tools.execute({
    calls: [{ type: 'tool_call', id: callId, name, arguments: JSON.stringify(args) }],
    agent,
    signal: new AbortController().signal,
    log: { turn: 1, step: 1 },
  })
  const result = batch.results[0]?.result
  if (result === undefined) throw new Error('工具批次没有返回执行结果')
  return { callId, result }
}
