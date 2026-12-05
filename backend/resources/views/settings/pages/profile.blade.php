<div class="profile-settings-container">

    <form name="profile-form" action="{{ route('user.update', ['id' => $user->id]) }}" method="POST" enctype="multipart/form-data">
        @csrf

        <div class="profile-header-settings">

            <div class="profile-banner-settings"
                style="background-image: url('{{ route('file.preview', ['id' => $user->coverPicture?->file_id ?? 0]) }}');">
            </div>

            <div class="profile-header-content-settings">

                <div class="profile-avatar-wrapper-settings">
                    <img src="{{ route('file.preview', ['id' => $user->profilePicture?->file_id ?? 0]) }}" class="profile-avatar">
                    <div 
                        class="profile-avatar-frame profile-avatar-frame-settings"
                        data-border-id="{{ $user->profilePicture?->border_id ?? 0 }}"
                        style="background-image: url('{{ route('file.preview', ['id' => $user->profilePicture?->border?->file_id ?? 0]) }}')"
                    ></div>
                </div>

            </div>

        </div>

        <div class="profile-settings-picture-buttons-container">

            {{-- Cover Picture --}}
            <div class="profile-cover-picture-actions">
                <input type="file" name="cover_picture" id="cover_picture_input" accept="image/*">
                <button class="btn-hellmione" id="upload-cover-picture-button">Upload cover picture</button>
            </div>

            @if ($user->coverPicture != null)
                <input type="hidden" name="cover_picture_id" value="{{ $user->coverPicture->file_id }}">
            @endif

            {{-- Profile Picture --}}
            <div class="profile-picture-actions">
                <input type="file" name="profile_picture" id="profile_picture_input" style="display: none;" accept="image/*">
                <button class="btn-hellmione" id="upload-profile-picture-button">Upload profile picture</button>
            </div>
        </div>

        @if ($user->profilePicture != null)
            <input type="hidden" name="profile_picture_id" value="{{ $user->profilePicture->file_id }}">
        @endif

        @if ($user->profilePicture->border != null)
            <input type="hidden" name="profile_picture_border_id" value="{{ $user->profilePicture->border->id }}">
        @endif

        {{-- Profile picture borders --}}
        <div class="profile-form-container profile-form-border-container">
            <label for="border">Profile Picture Borders</label>
            <div class="profile-border-container" id="border">

                <div class="profile-border-item" data-border-id="0">
                    <div class="border-item-img-container">
                        <img src="">
                    </div>
                    <div class="border-item-data-container">
                        <span class="border-item-name">None</span>
                        <span class="border-item-author"></span>
                    </div>
                </div>

                @foreach ($borders as $border)
                    <div class="profile-border-item" data-border-id="{{ $border->id }}">
                        <div class="border-item-img-container">
                            <img src="{{ route('file.preview', ['id' => $border->file_id]) }}" alt="{{ $border->name }}">
                        </div>
                        <div class="border-item-data-container">
                            <span class="border-item-name">{{ $border->name }}</span>
                            <span class="border-item-author">{{ $border->author }}</span>
                        </div>
                    </div>
                @endforeach
            </div>
        </div>

        @if($user->profilePicture?->border_id ?? 0 != 0)
            <input type="hidden" name="profile_picture_border_id" value="{{ $user->profilePicture?->border_id ?? 0 }}">
        @endif

        {{-- Name --}}
        <div class="profile-form-container profile-form-name-container">
            <label for="name">Name</label>
            <textarea type="text" name="name" id="name" value="{{ $user->name }}" placeholder="name"></textarea>
        </div>

        {{-- Title --}}
        <div class="profile-form-container profile-form-title-container">
            <label for="name">Title</label>
            <input class="hellmione-generic-form-input" type="text" name="title" id="title" value="{{ $user->title }}" placeholder="Title">
        </div>


        <button class="btn-hellmione" type="submit">Save</button>
    </form>
</div>

@include('js.importmap');
<script src="/assets/js/CKEditor/Editor/ckeditor5-nano-config.js" type="module"></script>

<script type="module" >
    /**
     * CKEditor 5
     */
    import { ClassicEditor } from 'ckeditor5';
    import FileUploadHandler from '{{ Vite::asset('resources/js/Handlers/File/Upload/FileUploadHandler.js') }}';

    let form = document.querySelector('form[name="profile-form"]');

    let nameEditor = ClassicEditor
        .create( document.querySelector( '#name' ), window.CKEditor5.nanoConfig )
        .then( editor => {

            editor.setData('{!!  $user->html_name !!}');

            form.addEventListener('submit', (event) => {
                event.preventDefault();

                let name = editor.getData();

                let formData = new FormData(form);
                formData.append('_token', '{{ csrf_token() }}');
                formData.append('name', name);
                formData.append('title', document.querySelector('#title').value);

                if(document.querySelector('input[name="profile_picture_id"]') != null){

                    formData.append('profile_picture_id', document.querySelector('input[name="profile_picture_id"]').value);
                }

                axios.post('{{ route('user.update') }}', formData)
                .then(response => {

                    if(response.data.error === false){
                        //window.location.reload();
                    }
                });
            });

        } )
        .catch( error => {
            console.error( error );
        } );
  
        document.addEventListener('DOMContentLoaded', () => {

            let profilePictureInput = document.querySelector('#profile_picture_input');

            document.querySelector('#upload-profile-picture-button').addEventListener('click', (e) => {
                e.preventDefault();
                profilePictureInput.click();
            });

            profilePictureInput.addEventListener('change', (e) => {

                let filePreviewUrl = '{{ route('file.preview', ['id' => 0]) }}';

                let fileUploadHandler = new FileUploadHandler(
                    {
                        upload: '{{ route('file.upload') }}'
                    }, 
                    '{{ csrf_token() }}'
                );
                let promises =fileUploadHandler.handleFileUpload(e.target.files);

                Promise.all(promises).then(response => {

                    let data = response[0].data;

                    document.querySelector('.profile-avatar-wrapper-settings img').src = filePreviewUrl.replace('0', data.id);

                    //Remove previous hidden input
                    let prevHiddenInput = form.querySelector('input[name="profile_picture_id"]');

                    if(prevHiddenInput != null){
                        prevHiddenInput.remove();
                    }

                    //Insert hidden input
                    let hiddenInput = document.createElement('input');
                    hiddenInput.setAttribute('type', 'hidden');
                    hiddenInput.setAttribute('name', 'profile_picture_id');
                    hiddenInput.setAttribute('value', data.id);
                    form.appendChild(hiddenInput);

                }).catch(error => {
                    console.error(error);
                });
            });

            /**
             * Cover Picture
             */
            let coverPictureInput = document.querySelector('#cover_picture_input');

            document.querySelector('#upload-cover-picture-button').addEventListener('click', (e) => {
                e.preventDefault();
                coverPictureInput.click();
            });

            coverPictureInput.addEventListener('change', (e) => {

                let filePreviewUrl = '{{ route('file.preview', ['id' => 0]) }}';

                let fileUploadHandler = new FileUploadHandler(
                    {
                        upload: '{{ route('file.upload') }}'
                    }, 
                    '{{ csrf_token() }}'
                );
                let promises =fileUploadHandler.handleFileUpload(e.target.files);

                Promise.all(promises).then(response => {

                    let data = response[0].data;

                    document.querySelector('.profile-cover-picture-holder img').src = filePreviewUrl.replace('0', data.id);

                    //Remove previous hidden input
                    let prevHiddenInput = form.querySelector('input[name="cover_picture_id"]');

                    if(prevHiddenInput != null){
                        prevHiddenInput.remove();
                    }

                    //Insert hidden input
                    let hiddenInput = document.createElement('input');
                    hiddenInput.setAttribute('type', 'hidden');
                    hiddenInput.setAttribute('name', 'cover_picture_id');
                    hiddenInput.setAttribute('value', data.id);
                    form.appendChild(hiddenInput);

                }).catch(error => {
                    console.error(error);
                });
            });

            /**
             * Borders
             */
            document.querySelectorAll('.profile-border-item').forEach(element => {

                    element.addEventListener('click', (e) => {

                    let borderId = element.getAttribute('data-border-id');

                    if(borderId == 0)
                    {
                        let hiddenInput = document.querySelector('input[name="profile_picture_border_id"]');
                        if(hiddenInput != null){
                            hiddenInput.remove();
                        }
                    }
                    else {

                        //Remove previous hidden input
                        let prevHiddenInput = form.querySelector('input[name="profile_picture_border_id"]');
                        if(prevHiddenInput != null){
                            prevHiddenInput.remove();
                        }

                        //Insert hidden input
                        let hiddenInput = document.createElement('input');
                        hiddenInput.setAttribute('type', 'hidden');
                        hiddenInput.setAttribute('name', 'profile_picture_border_id');
                        hiddenInput.setAttribute('value', borderId);
                        form.appendChild(hiddenInput);

                        document.querySelector('input[name="profile_picture_border_id"]').value = element.getAttribute('data-border-id');
                    }
                    
                    document.querySelector('.profile-avatar-frame').style.backgroundImage = `url('${element.querySelector('.border-item-img-container img').src}')`;

                });
            });
        });
</script>