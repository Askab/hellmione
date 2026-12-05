import {
    ContextualBalloon,
    Plugin,
    View,
    ViewCollection
} from 'ckeditor5';

export default class CustomEmojiCommandPlugin extends Plugin {

    query = '';
    isOpen = false;
    activeIndex = 0;
    commands = [];

    static get requires() {
        return [ ContextualBalloon ];
    }

    init() {
        const editor = this.editor;

        this.balloon = editor.plugins.get(ContextualBalloon);

        this.isOpen = false;
        this.query = '';
        this.activeIndex = 0;
        this._slashPosition = null;

        // 1️⃣ Schema bővítése
        editor.model.schema.extend('imageInline', { allowAttributes: ['class'] });

        // 2️⃣ Konverzió: model attribútum -> view attribútum
        editor.conversion.attributeToAttribute({
            model: 'class',
            view: 'class'
        });

        /**
         * @todo load custom emoticons from url
         */
        this.emoticons = [];

        fetch('/custom-emojis/all')
        .then(response => response.json())
        .then(data => {
            this.emoticons = data.data;
            
            this.emoticons.forEach(emoticon => {
                this.commands.push({
                    id: emoticon.name,
                    label: emoticon.name,
                    icon: '/file/preview/' + emoticon.file_id,
                    run: () => 
                        {  
                            editor.model.change(writer => {
                                const fileUrl = "/file/preview/" + emoticon.file_id;

                                // A jelenlegi selection-től kapott pozíció
                                let insertPosition = editor.model.document.selection.getFirstPosition();

                                // Block image létrehozása
                                const imageElement = writer.createElement('imageInline', { src: fileUrl, class: 'custom-emoticon' });

                                // Beszúrás
                                writer.insert(imageElement, insertPosition);

                                // Selection a kép után
                                writer.setSelection(imageElement, 'after');
                            });
                        }
                })
            })
        });

        this.filtered = [...this.commands];

        this.listView = this._createListView();

        editor.editing.view.document.on('keydown', (evt, data) => {
            this._handleKeydown(data);
        });
    }

    // =========================
    // KEY HANDLING
    // =========================

    _handleKeydown(data) {

        //console.log(data.domEvent.key);

        if ((data.keyCode === 111 || data.domEvent.key === '/') && !this.isOpen) {
            this._open();
            return;
        }

        switch (data.keyCode) {

            case 40: //ArrowDown
                data.preventDefault();
                this.activeIndex = (this.activeIndex + 1) % this.filtered.length;
                this._render();
                break;

            case 38: //ArrowUp
                data.preventDefault();
                this.activeIndex =
                    (this.activeIndex - 1 + this.filtered.length) % this.filtered.length;
                this._render();
                break;

            case 13: //Enter
                data.preventDefault();
                
                if(this.isOpen == true){
                    this._execute(this.filtered[this.activeIndex]);
                }
                break;

            case 27: //Escape
                this._close();
                break;

            case 8: //Backspace
                if (this.query.length === 0) {
                    this._close();
                } else {
                    this.query = this.query.slice(0, -1);
                    this._filter();
                }
                break;

            default:
                this.query += String.fromCharCode(data.keyCode);
                this._filter();
        }
    }

    // =========================
    // OPEN / CLOSE
    // =========================

    _open() {
        const editor = this.editor;

        editor.model.change(writer => {
            this._slashPosition = editor.model.document.selection.getFirstPosition();
        });

        this.query = '';
        this.activeIndex = 0;
        this.filtered = [...this.commands];

        const view = editor.editing.view;
        const domRange = view.domConverter.viewRangeToDom(
            view.document.selection.getFirstRange()
        );

        this.balloon.add({
            view: this.listView,
            position: { target: domRange }
        });

        this._render();
        this.isOpen = true;
    }

    async _close() {
        if (!this.isOpen) return;

        let sleep = new Promise(resolve => setTimeout(resolve, 150));
        await sleep;

        this.balloon.remove(this.listView);
        this.isOpen = false;
        this.query = '';
        this.activeIndex = 0;
    }

    // =========================
    // FILTER
    // =========================

    _filter() {
        this.filtered = this.commands.filter(cmd =>
            cmd.label.toLowerCase().includes(this.query.toLowerCase())
        );

        this.activeIndex = 0;
        this._render();
    }

    // =========================
    // EXECUTE
    // =========================

    _execute(command) {

        if (!command || !command === undefined)
        {
            this._close();
            return;
        }

        const editor = this.editor;

        editor.model.change(writer => {

            const end = editor.model.document.selection.getFirstPosition();
            const start = this._slashPosition;

            if (start && start.isBefore(end)) {
                writer.remove(writer.createRange(start, end));
            }
        });

        console.log('emot', command);

        command.run();

        this._close();

        this.isOpen = false;
    }

    // =========================
    // UI
    // =========================

    _createListView() {
        const view = new View();
        view.items = new ViewCollection();

        view.setTemplate({
            tag: 'div',
            attributes: {
                class: 'slash-command-panel ck-dropdown__panel-visible',
                style: 'background-color: var(--bg-main);border:1px solid #ddd;border-radius:6px;padding:4px;min-width:180px;'
            },
            children: view.items
        });

        return view;
    }

    _render() {
        const locale = this.editor.locale;

        this.listView.items.clear();

        this.filtered.forEach((cmd, index) => {

            const item = new View(locale);

            item.setTemplate({
                tag: 'div',
                attributes: {
                    style: `
                        display: flex;
                        flex-direction: row;     /* ← itt fontos */
                        align-items: center;
                        padding:6px 10px;
                        cursor:pointer;
                        background:${index === this.activeIndex ? '#757575' : 'transparent'};
                    `
                },
                children: [
                    { tag: 'img', attributes: { src: cmd.icon, style: 'width:16px;height:16px;margin-right:6px;' } },
                    { text: cmd.label }
                ]
            });

            // Rendereljük a DOM event listener miatt
            if (!item.isRendered) item.render();

            // Event listener
            item.element.addEventListener('mousedown', (evt) => {
                evt.preventDefault();
                this.editor.editing.view.focus();
                this._execute(cmd);
            });

            this.listView.items.add(item);
        });
    }
}