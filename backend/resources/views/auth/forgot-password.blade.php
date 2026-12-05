@include('frame.header')

<div class="password-header-settings">
    <div class="password-header">Forgot password</div>
</div>

<form name="password-form" action="{{ route('password.forgot.auth') }}" method="POST">

    @csrf

    <div class="password-input-container">
        <div class="password-input-wrapper"><input class="hellmione-generic-form-input"
                placeholder="Email" type="email" name="email" autocomplete="off">
        </div>
    </div>

    <div class="password-submit-button-container">
        <button class="btn-hellmione password-submit-button">Get new password link</button>
    </div>

</form>

<script type="module">

    import ForgotPasswordHandler from '{{ Vite::asset('resources/js/Handlers/Password/ForgotPasswordHandler.js') }}';

    document.querySelector('.password-submit-button').addEventListener('click', (e) => {

        e.preventDefault();
        let handler = new ForgotPasswordHandler('{{ csrf_token() }}');
        handler.submit();
    });

</script>