@include('frame.header')

<!-- Logo -->
<div data-mdb-input-init class="form-outline mb-4 hellmione-logo-container">
    <img src="/assets/img/Hellmione_Logo_Size_42.png" class="img-fluid" alt="Hellmione Logo">
</div>

<div class="register-verify-info-container">
    <h1>{{ $message }}</h1>
    <a href="{{ route('login') }}" class="btn-hellmione">Login</a>
</div>