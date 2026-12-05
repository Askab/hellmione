@include('frame.header')

<div class="password-header-settings">
    <div class="password-header">Password</div>
</div>

<form name="password-form" action="{{ route('password.reset.auth') }}" method="POST">

    @csrf

    <input type="hidden" name="token" value="">

    <div class="password-input-container">
        <div class="password-input-wrapper">
            <input class="hellmione-generic-form-input" placeholder="Email"
                type="email" name="email" autocomplete="off">
        </div>
    </div>

    <div class="password-strength-meter-container">
        <div class="password-strength-meter"></div>
    </div>
    <div class="password-input-container">
        <div class="password-input-wrapper">
            <input class="hellmione-generic-form-input" placeholder="New password"
                type="password" name="password" autocomplete="off">
        </div>
    </div>
    <div class="password-input-container">
        <div class="password-input-wrapper">
            <input class="hellmione-generic-form-input"
                placeholder="Confirm new password" type="password" name="password_confirm" autocomplete="off">
        </div>
    </div>

    <div class="password-submit-button-container">
        <button class="btn-hellmione password-submit-button">Save</button>
    </div>

</form>

<script type="module">

    import Password from '{{ Vite::asset('resources/js/Templates/Settings/Pages/Password.js') }}';
    import ForgotPasswordHandler from '{{ Vite::asset('resources/js/Handlers/Password/ForgotPasswordHandler.js') }}';

    document.addEventListener('DOMContentLoaded', () => {

        let emailInput = document.querySelector('input[name="email"]');

        const urlParams = new URLSearchParams(window.location.search);
        const email = urlParams.get('email');

        emailInput.value = email;

        let tokenInput = document.querySelector('input[name="token"]');

        tokenInput.value = window.location.href.split('/').pop().split('?')[0];

        let newPasswordInput = document.querySelector('input[name="password"]');
        let passwordStrengthMeter = document.querySelector('.password-strength-meter');

        newPasswordInput.addEventListener('keyup', (e) => {
            Password.updatePasswordStrengthMeter(e.target.value, passwordStrengthMeter);
        });

        let passwordSubmitButton = document.querySelector('.password-submit-button');

        passwordSubmitButton.addEventListener('click', (e) => {
            e.preventDefault();
            let handler = new ForgotPasswordHandler('{{ csrf_token() }}');
            handler.submitReset();
        });
        
    });

    
</script>