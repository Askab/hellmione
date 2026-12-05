export default class CKEEvents {

    static assignEvents(editor, form) {

        /**
         * Send with enter
         */
        editor.editing.view.document.on('keydown', (evt, data) => {

            if (data.keyCode === 13 && !data.shiftKey) {

                const isDropdownOpen = document.querySelector('.ck-dropdown__panel-visible');

                if (isDropdownOpen) {
                    return;
                }

                /*if(document.querySelector('.ck-editor__editable') === document.activeElement)
                    return;*/

                data.preventDefault();
                form.querySelector(".message-send-button").click();
            } 
            else if(data.keyCode === 13 && data.shiftKey) {
                //shift + enter creates a br tag
                editor.execute('shiftEnter');
                //cancel enter event to prevent p tag
                data.preventDefault();
                evt.stop();
            }
        });

        /**
         * Mentions
         */
        editor.model.document.on('change:data', () => {

            for (const change of editor.model.document.differ.getChanges()) {

                if (change.type === 'insert') {

                    const node = change.position.nodeAfter;

                    if (node && node.getAttribute && node.getAttribute('mention')) {

                        const mentionData = node.getAttribute('mention');

                        window.dispatchEvent(new CustomEvent('mention:selected', {
                            detail: mentionData
                        }));
                    }
                } else if (change.type === 'remove') {

                    const node = change.position.nodeBefore;

                    if (node && node.getAttribute && node.getAttribute('mention')) {

                        const mentionData = node.getAttribute('mention');

                        window.dispatchEvent(new CustomEvent('mention:removed', {
                            detail: mentionData
                        }));
                    }
                }
            }
        });

        window.addEventListener('mention:selected', (e) => {
            console.log('Mention kiválasztva:', e.detail);

            let hiddenInput = document.createElement('input');
            hiddenInput.type = 'hidden';
            hiddenInput.name = 'mentions[]';
            hiddenInput.value = e.detail.userId;
            form.appendChild(hiddenInput);
        });

        window.addEventListener('mention:removed', (e) => {
            console.log('Mention törölve:', e.detail);

            let hiddenInput = document.querySelector(`input[name="mentions[]"][value="${e.detail.userId}"]`);
            form.removeChild(hiddenInput);
        });

        /**
         * URL parsing
         */
        editor.editing.view.document.on('paste', (evt, data) => {
            const text = data.dataTransfer.getData('text/plain');

            const urlRegex = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/;

            if (urlRegex.test(text)) {
                // prevent default paste handling
                evt.stop();

                // delay a model update-ig
                setTimeout(() => {
                    const viewFragment = editor.data.processor.toView(
                        text.replace(urlRegex, url => 
                            `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
                        )
                    );

                    const modelFragment = editor.data.toModel(viewFragment);

                    editor.model.change(writer => {
                        editor.model.insertContent(
                            modelFragment,
                            editor.model.document.selection
                        );
                    });
                }, 0);
            }
        });
    }
}