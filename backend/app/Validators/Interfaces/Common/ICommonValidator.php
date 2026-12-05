<?php

namespace App\Validators\Interfaces\Common;

use Illuminate\Http\Request;

interface ICommonValidator {

    //public function validateList(Request $request) : array;

    public function validateGet(Request $request) : array;

    public function validateNew(Request $request) : array;

    public function validateUpdate(Request $request) : array;

    public function validateDelete(Request $request) : array;
}