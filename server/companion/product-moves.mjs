import { heatRank } from "../product-common.mjs";
import { sizeProblem } from "../room-rules.mjs";
import { allGames } from "../connection-games.mjs";

/** Cheap consensual room participation; every returned action still goes through performAction. */
export function companionProductMoves(
  view,
  { noFlirt = false, rematch = null } = {},
) {
  const members = view?.members ?? [],
    self = members.find((m) => m.id === view?.you);
  if (
    !self?.isCompanion ||
    !view.players?.includes(view.you) ||
    ["waiting", "closed"].includes(view.phase) ||
    ["paused", "limit", "leaving"].includes(view.companion?.status)
  )
    return [];
  const moves = [],
    product = view.product ?? {};
  const playing = view.phase !== "finished";
  const proposal = product.moodProposal;
  if (
    playing &&
    typeof proposal?.id === "string" &&
    !proposal.voted &&
    Object.hasOwn(heatRank, proposal.heat)
  ) {
    const ceiling = view.companionCeiling ?? "afterdark";
    const withinCeiling =
      Object.hasOwn(heatRank, ceiling) &&
      heatRank[proposal.heat] <= heatRank[ceiling];
    const raisesMood =
      Object.hasOwn(heatRank, view.heat) &&
      heatRank[proposal.heat] > heatRank[view.heat];
    moves.push({
      kind: "mood-vote",
      action: "mood-vote",
      input: {
        round: view.round,
        proposalId: proposal.id,
        yes: withinCeiling && !(noFlirt && raisesMood),
      },
      suffix: proposal.id,
    });
  }
  const story = product.storyRequest;
  if (
    view.phase === "reveal" &&
    typeof story?.id === "string" &&
    story.to === view.you &&
    story.round === view.round &&
    !story.resolved
  )
    moves.push({
      kind: "story-response",
      action: "story-response",
      input: { round: view.round, id: story.id, choice: "text" },
      suffix: story.id,
    });
  if (
    view.phase === "finished" &&
    members.length === 2 &&
    members.filter((m) => m.isCompanion).length === 1 &&
    !rematch?.roomId
  ) {
    const human = members.find((m) => !m.isCompanion),
      mode = rematch?.plans?.[human?.id];
    if (
      human &&
      rematch?.votes?.includes(human.id) &&
      [...allGames, "mix"].includes(mode) &&
      !sizeProblem(mode, 2) &&
      (!rematch.votes.includes(view.you) || rematch.plans?.[view.you] !== mode)
    )
      moves.push({
        kind: "rematch",
        action: "rematch",
        input: { yes: true, mode },
        suffix: human.id + ":" + mode,
      });
  }
  return moves;
}
