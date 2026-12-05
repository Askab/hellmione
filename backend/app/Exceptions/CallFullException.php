<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * The call already has config('webrtc.max_participants') participants.
 */
class CallFullException extends RuntimeException {}
