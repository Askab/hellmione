<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('app:clear-expired-mutes')->everyMinute();