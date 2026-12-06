<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('app:clear-expired-mutes')->everyMinute();
Schedule::command('app:prune-pending-attachments')->hourly();

Schedule::command('app:prune-presence')->everyMinute();
