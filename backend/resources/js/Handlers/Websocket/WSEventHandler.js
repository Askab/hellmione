import Message from "./Events/Message";
import Group from "./Events/Group";
import Reaction from "./Events/Reaction";
import User from "./Events/User";
import Voice from "./Events/Voice";

export default class WSEventHandler {

    classes = {
        message: Message,
        group: Group,
        reaction: Reaction,
        user: User,
        voice: Voice
    }

    data = {};

    constructor(data) {
        this.data = data;

        if(this.data.data != null){

            this.data.data._frontend = {};
            this.data.data._frontend.currentUser = window.currentUser;
        } else {

            this.data._frontend = {};
            this.data._frontend.currentUser = window.currentUser;
        }
    }

    handle() {
        
        if(this.data.type)
        {
            let eventNameData = this.data.type.split('.');

            let className = eventNameData[0];
            let methodName = eventNameData[1];

            let dynamicClassInstance = new this.classes[className]();
            dynamicClassInstance[methodName](this.data.data ?? this.data);
        }
    }
}