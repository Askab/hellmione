/**
 * This configuration was generated using the CKEditor 5 Builder. You can modify it anytime using this link:
 * https://ckeditor.com/ckeditor-5/builder/#installation/NoVgNARATAdAjABhgikBsaAsW0E4RoAcChicWuuU2GmcUGCmdA7FIahAKYB2qcYYAIEIwIsQF1IXAMYBDXACNMMiBKA=
 */

import {
	InlineEditor,
	Autosave,
	Essentials,
	Paragraph,
	Bold,
	Italic,
	Underline,
	Strikethrough,
	Subscript,
	Superscript,
	FontBackgroundColor,
	FontColor,
	FontFamily,
	//FontSize,
	BalloonToolbar
} from 'ckeditor5';

/**
 * Create a free account with a trial: https://portal.ckeditor.com/checkout?plan=free
 */
const LICENSE_KEY = 'GPL'; // or <YOUR_LICENSE_KEY>.

const editorNanoConfig = {
	toolbar: {
		items: [
			'undo',
			'redo',
			'|',
			//'fontSize',
			'fontFamily',
			'fontColor',
			'fontBackgroundColor',
			'|',
			'bold',
			'italic',
			'underline',
			'strikethrough',
			'subscript',
			'superscript'
		],
		shouldNotGroupWhenFull: false
	},
	plugins: [
		Autosave,
		BalloonToolbar,
		Bold,
		Essentials,
		FontBackgroundColor,
		FontColor,
		FontFamily,
		//FontSize,
		Italic,
		Paragraph,
		Strikethrough,
		Subscript,
		Superscript,
		Underline
	],
	balloonToolbar: ['bold', 'italic', 'fontColor', 'fontFamily'],
	fontFamily: {
		supportAllValues: true,
		options: [
			'default',
			'Baby Gemoy, Helvetica, sans-serif;',
			'Ubuntu, Arial, sans-serif',
			'Ubuntu Mono, Courier New, Courier, monospace',
			'Uni Sans, Helvetica, sans-serif;',
			'Uni Sans Heavy, Helvetica, sans-serif;',
			'Comic Sans MS/Comic Sans MS, cursive;',
			'Courier New/Courier New, Courier, monospace;',
			'Georgia/Georgia, serif;',
			'Harry P, Helvetica, sans-serif;',
			'Lucida Sans Unicode/Lucida Sans Unicode, Lucida Grande, sans-serif;',
			'Tahoma/Tahoma, Geneva, sans-serif;',
			'Pricedown, Helvetica, sans-serif;',
			'RansomNote, Helvetica, sans-serif;',
			'Resident Evil Large, Helvetica, sans-serif;',
			'Roboto Black, Helvetica, sans-serif;',
			'Silent Hell of Cheryl, Helvetica, sans-serif;',
			'Times New Roman/Times New Roman, Times, serif;',
			'Trebuchet MS/Trebuchet MS, Helvetica, sans-serif;',
			'Verdana/Verdana, Geneva, sans-serif;',
			'Wednesday, Helvetica, sans-serif;'
		]
	},
	fontSize: {
		options: [10, 12, 14, 'default', 18, 20, 22],
		supportAllValues: true
	},
	initialData:"",
	licenseKey: LICENSE_KEY,
	placeholder: 'Type or paste your content here!'
};

export default editorNanoConfig;