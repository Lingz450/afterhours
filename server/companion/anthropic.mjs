import Anthropic from "@anthropic-ai/sdk";
const liveModels = new Set(["claude-sonnet-5-5", "claude-haiku-5-5"]);
// A local schema check remains necessary after provider refusal/truncation and
// for injected providers. Game-state validation belongs to performAction.
function valid(value, schema) {
  if (!schema) return false;
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  const type =
    value === null
      ? "null"
      : Array.isArray(value)
        ? "array"
        : typeof value === "number" && Number.isInteger(value)
          ? "integer"
          : typeof value;
  if (
    !types.includes(type) &&
    !(type === "integer" && types.includes("number"))
  )
    return false;
  if (schema.enum && !schema.enum.includes(value)) return false;
  if (type === "object") {
    if ((schema.required ?? []).some((k) => !Object.hasOwn(value, k)))
      return false;
    for (const [k, v] of Object.entries(value)) {
      if (!schema.properties?.[k]) {
        if (schema.additionalProperties === false) return false;
      } else if (!valid(v, schema.properties[k])) return false;
    }
  }
  if (type === "array" && value.some((v) => !valid(v, schema.items)))
    return false;
  return true;
}
async function completeCompanion({
  model,
  system,
  messages,
  schema,
  maxTokens = 450,
  timeoutMs = 6500,
  client,
}) {
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 1200)
    throw Error("Invalid bounded output token limit.");
  const timeout = Math.max(250, Math.min(8000, Number(timeoutMs) || 6500));
  const sdk =
    client ??
    new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      maxRetries: 0,
      timeout,
    });
  const response = await sdk.messages.create(
    {
      model,
      system,
      messages,
      max_tokens: maxTokens,
      thinking: {
        type: model === "claude-sonnet-5-5" ? "between_tools" : "adaptive",
      },
      output_config: { effort: "low", format: { type: "json_schema", schema } },
    },
    { timeout, maxRetries: 0 },
  );
  if (response.stop_reason !== "end_turn") {
    const error = Error("Companion output incomplete or refused.");
    error.usage = response.usage;
    throw error;
  }
  try {
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    const data = JSON.parse(text);
    if (!valid(data, schema)) throw Error("schema");
    return { data, usage: response.usage };
  } catch {
    const error = Error("Invalid companion structured output.");
    error.usage = response.usage;
    throw error;
  }
}
export async function generateCompanion(input) {
  if (!liveModels.has(input.model))
    throw Error("This model is not permitted for live companions.");
  return completeCompanion(input);
}
// Offline-only evaluator entry. No application route imports this function.
export async function judgeCompanion({ approved = false, ...input }) {
  if (!approved)
    throw Error("Offline judging requires explicit paid-evaluation approval.");
  return completeCompanion({ ...input, model: "claude-opus-5-5" });
}
