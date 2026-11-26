<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return ['app' => 'StudyFlow API', 'version' => app()->version()];
});
