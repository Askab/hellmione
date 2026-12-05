@include('frame.meta')

<body class="antialiased bg-gray-100 dark:bg-gray-900">
    @include('frame.nav')
    <script type="module">
        @if(auth()->check())

            import WSEventHandler from '{{ Vite::asset('resources/js/Handlers/Websocket/WSEventHandler.js') }}';

            document.addEventListener('DOMContentLoaded', () => {

                const userId = {{ auth()->user()->id }};

                if (window.Echo) {

                    window.Echo.private(`websocket.user.${userId}`)
                        .listen(".websocket.user.event", (e) => {
                            console.log('Got event:', e);

                            let handler = new WSEventHandler(e.data);
                            handler.handle();

                        });
                }
            });
            
        @endif
    </script>