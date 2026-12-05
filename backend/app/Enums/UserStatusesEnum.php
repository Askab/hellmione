<?php

namespace App\Enums;

enum UserStatusesEnum: int
{
    case AVAILABLE = 1;

    case AFK = 2;

    case BUSY = 3;

    case INVISIBLE = 4;

    case GONE_POOPING = 5;

    case GONE_FACE_WASHING = 6;

    case OFFLINE = 7;
}