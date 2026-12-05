<?php

namespace App\Validators\Interfaces\Voice;

use Illuminate\Http\Request;

interface IVoiceValidator
{
    public function validateJoin(Request $request): array;

    public function validateLeave(Request $request): array;

    /** /api: optional media flags (muted, deafened, camera, screen) */
    public function validateApiMedia(Request $request): array;

    /** /api: { to, type: offer|answer|candidate, sdp | candidate } */
    public function validateApiSignal(Request $request): array;
}
