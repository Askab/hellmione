@include('frame.header')

<!-- Logo -->
<div data-mdb-input-init class="form-outline mb-4 hellmione-logo-container">
    <img src="/assets/img/Hellmione_Logo_Size_42.png" class="img-fluid" alt="Hellmione Logo">
</div>

<div class="password-header-settings">
    <div class="password-header">Registration</div>
</div>

<form name="password-form" action="{{ route('password.reset.auth') }}" method="POST">

    @csrf

    <div class="password-input-container">
        <div class="password-input-wrapper">
            <input class="hellmione-generic-form-input" placeholder="Username"
                type="text" name="name" autocomplete="off">
        </div>
    </div>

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
            <input class="hellmione-generic-form-input" placeholder="Password"
                type="password" name="password" autocomplete="off">
        </div>
    </div>
    <div class="password-input-container">
        <div class="password-input-wrapper">
            <input class="hellmione-generic-form-input"
                placeholder="Confirm password" type="password" name="password_confirm" autocomplete="off">
        </div>
    </div>

    <div class="password-submit-button-container">
        <button class="btn-hellmione password-submit-button">Register</button>
    </div>

</form>

<script type="module">

    import Password from '{{ Vite::asset('resources/js/Templates/Settings/Pages/Password.js') }}';
    import RegistrationHandler from '{{ Vite::asset('resources/js/Handlers/Registration/RegistrationHandler.js') }}';

    document.addEventListener('DOMContentLoaded', () => {

        let emailInput = document.querySelector('input[name="email"]');

        let passwordInput = document.querySelector('input[name="password"]');
        let passwordStrengthMeter = document.querySelector('.password-strength-meter');

        passwordInput.addEventListener('keyup', (e) => {
            Password.updatePasswordStrengthMeter(e.target.value, passwordStrengthMeter);
        });

        let passwordSubmitButton = document.querySelector('.password-submit-button');

        passwordSubmitButton.addEventListener('click', (e) => {
            e.preventDefault();
            let handler = new RegistrationHandler();
            handler.submit();
            
        });
        
    });
</script>