@include('frame.header')

{{-- Source: https://mdbootstrap.com/docs/standard/extended/login/ --}}

<section class="vh-100 login-section">
  <div class="container-fluid h-custom">
    <div class="row d-flex justify-content-center align-items-center h-100">
      
      <div class="col-md-8 col-lg-6 col-xl-4 offset-xl-1">
        <form name="login-form">

          <!-- Logo -->
          <div data-mdb-input-init class="form-outline mb-4 hellmione-logo-container">
            <img src="/assets/img/Hellmione_Logo_Size_42.png" class="img-fluid" alt="Hellmione Logo">
          </div>

          <!-- Mic wand -->
          <div data-mdb-input-init class="form-outline mb-4">
            <img src="/assets/img/Elder_Microphone_Only.png" class="img-fluid" alt="Hellmione Logo">
          </div>

          <!-- Email input -->
          <div data-mdb-input-init class="form-outline mb-4">
            <input name="email" type="email" id="form3Example3" class="form-control form-control-lg hellmione-generic-form-input"
              placeholder="Enter a valid email address" />
            <label class="form-label" for="form3Example3">Email address</label>
          </div>

          <!-- Password input -->
          <div data-mdb-input-init class="form-outline mb-3">
            <input name="password" type="password" id="form3Example4" class="form-control form-control-lg hellmione-generic-form-input"
              placeholder="Enter password" />
            <label class="form-label" for="form3Example4">Password</label>
          </div>

          <div class="d-flex justify-content-between align-items-center">
            <!-- Checkbox -->
            <div class="form-check mb-0">
              <input class="form-check-input me-2" type="checkbox" value="" id="form2Example3" name="remember_me" />
              <label class="form-check-label" for="form2Example3">
                Remember me
              </label>
            </div>
            <a href="{{ route('password.forgot') }}" class="text-body forgot-password">Forgot password?</a>
          </div>
          
          <div class="text-center mt-4 pt-2 align-items-center">
            <button id="login-submit" type="button" data-mdb-button-init data-mdb-ripple-init class="btn btn-primary btn-lg login-button"
              style="padding-left: 2.5rem; padding-right: 2.5rem;">Login</button>

              @if($isRegisterActive == true)
                <p class="small fw-bold mt-2 pt-1 mb-0">Don't have an account? <a href="{{ route('register') }}" class="hellmione-link">Register</a></p>
              @endif

          </div>

        </form>
      </div>
    </div>
  </div>
  <div
    class="d-flex flex-column flex-md-row text-center text-md-start justify-content-between py-4 px-4 px-xl-5 login-footer"
    >
    <!-- Copyright -->
    <div class="text-white mb-3 mb-md-0">
      Copyright © {{ date('Y') }}. All rights reserved.
    </div>
    <!-- Copyright -->
    <!-- Right -->
     <div class="text-white mb-3 mb-md-0">
      Powered by ELDER MIC
    </div>
  </div>
</section>

<script type="module">
    
    import LoginHandler from '{{ Vite::asset('resources/js/Handlers/Login/LoginHandler.js') }}';

    let loginHandler = new LoginHandler('{{ csrf_token() }}');
    loginHandler.authenticate();

</script>