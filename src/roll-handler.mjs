import { SHARED_ACTION_TYPES } from "./constants.mjs";

export let RollHandler = null;

Hooks.once("tokenActionHudCoreApiReady", async (coreModule) => {
  /** @extends {RollHandler} */
  class TeriockRollHandler extends coreModule.api.RollHandler {
    /** @inheritdoc */
    async #handleActionClick(event, actor) {
      const { actionId, actionType } = this.action.system;
      if (actor) {
        switch (actionType) {
          case "child": {
            const document = await fromUuid(actionId);
            if (document) {
              if (event.type === "auxclick") {
                await document.sheet?.render(true);
              } else {
                await document.use({ actor, event });
              }
            }
            break;
          }
          case "tradecraft":
            actor.system.tradecrafts[actionId]?.execute({ event });
            break;
          case "attribute":
            actor.system.attributes[actionId]?.execute({ event });
            break;
          case "affinity":
            actor.run("resist", { event, type: actionId });
            break;
          case "command": {
            const ActivationCls = teriock.data.pseudoDocuments.activations.commands[actionId];
            const activation = new ActivationCls();
            activation.primaryAction();
            break;
          }
          case "takeHack":
          case "takeUnhack": {
            const forward = (actionType === "takeHack") !== (event.type === "auxclick");
            actor.run(forward ? "hack" : "unhack", { part: actionId });
            break;
          }
          case "toggleCondition": {
            actor.toggleStatusEffect(actionId.replace("toggle-", ""));
            break;
          }
          default:
            console.warn(`No handler found for action type "${actionType}"`);
        }
      }
    }

    /** @type {TeriockActor[]} */
    get actors() {
      if (this.actor) { return [this.actor]; }
      return SHARED_ACTION_TYPES.has(this.action.system.actionType) ? game.actors.rollers : game.actors.selected;
    }

    /** @inheritdoc */
    async handleActionClick(event) {
      if (this.action.system.actionType === "command") {
        this.#handleActionClick(event, this.actors[0]);
      } else {
        for (const actor of this.actors) {
          this.#handleActionClick(event, actor);
        }
      }
    }
  }

  RollHandler = TeriockRollHandler;
});
