<?php

namespace App\Enums;

enum MessageTypeEnum: int
{
    case NORMAL = 1;

    case JOINED = 2;

    case LEFT = 3;
    
    case KICKED = 4;
}