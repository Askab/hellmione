
import ReactionHandler from "../../Message/ReactionHandler";
import ReactionTemplates from "../../../Templates/Reactions/ReactionTemplates";
import CommonHelper from "../../../Helpers/CommonHelper";

export default class Reaction {
    constructor() {}

    toggle(data) {
        ReactionTemplates.reactionEvent(data, data.status);
    }
}