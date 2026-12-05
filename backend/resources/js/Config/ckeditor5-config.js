/**
 * This configuration was generated using the CKEditor 5 Builder. You can modify it anytime using this link:
 * https://ckeditor.com/ckeditor-5/builder/#installation/NoVgNARATAdAjABhgikAsBmKCogOwCcIGIceGAHBSKXmhQGx7YFoNwFVR4P2oQALAK6o4YYGLEIwUmQF1IBAGZ4ARkrgBDCHKA==
 */

import CustomEmojiCommandPlugin from '../CKEditor/Plugins/CustomEmojiCommandPlugin.js';

import {
	InlineEditor,
	Autosave,
	Essentials,
	Paragraph,
	Link,
	//ImageToolbar,
	Bold,
	ImageInsertViaUrl,
	AutoImage,
	Emoji,
	Mention,
	Italic,
	AutoLink,
	List,
	Table,
	TableToolbar,
	Underline,
	Strikethrough,
	Code,
	Subscript,
	Superscript,
	FontBackgroundColor,
	FontColor,
	FontFamily,
	FontSize,
	Highlight,
	ImageInline,
	Heading,
	BlockQuote,
	HorizontalLine,
	CodeBlock,
	BalloonToolbar
} from 'ckeditor5';

import translations from 'ckeditor5/translations/en.js';


/**
 * Create a free account with a trial: https://portal.ckeditor.com/checkout?plan=free
 */
const LICENSE_KEY = 'GPL'; // or <YOUR_LICENSE_KEY>.

const editorConfig = {
	toolbar: {
		items: [
			'undo',
			'redo',
			'|',
			'heading',
			'|',
			'fontSize',
			'fontFamily',
			'fontColor',
			'fontBackgroundColor',
			'|',
			'bold',
			'italic',
			'underline',
			'strikethrough',
			'subscript',
			'superscript',
			'code',
			'|',
			'emoji',
			'horizontalLine',
			'link',
			'insertImageViaUrl',
			'insertTable',
			'highlight',
			'blockQuote',
			'codeBlock',
			'|',
			'bulletedList',
			'numberedList'
		],
		shouldNotGroupWhenFull: false
	},
	plugins: [
		AutoImage,
		AutoLink,
		Autosave,
		BalloonToolbar,
		BlockQuote,
		Bold,
		Code,
		CodeBlock,
		Emoji,
		Essentials,
		FontBackgroundColor,
		FontColor,
		FontFamily,
		FontSize,
		Heading,
		Highlight,
		HorizontalLine,
		ImageInline,
		ImageInsertViaUrl,
		//ImageToolbar,
		Italic,
		Link,
		List,
		Mention,
		Paragraph,
		Strikethrough,
		Subscript,
		Superscript,
		Table,
		TableToolbar,
		Underline,
        CustomEmojiCommandPlugin
	],
	balloonToolbar: ['bold', 'italic', 'fontColor', 'fontSize', 'fontFamily' , '|', 'link', '|', 'bulletedList', 'numberedList'],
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
		options: [8, 10, 12, 14, 'default', 18, 20, 22],
		supportAllValues: true
	},
	heading: {
		options: [
			{
				model: 'paragraph',
				title: 'Paragraph',
				class: 'ck-heading_paragraph'
			},
			{
				model: 'heading1',
				view: 'h1',
				title: 'Heading 1',
				class: 'ck-heading_heading1'
			},
			{
				model: 'heading2',
				view: 'h2',
				title: 'Heading 2',
				class: 'ck-heading_heading2'
			},
			{
				model: 'heading3',
				view: 'h3',
				title: 'Heading 3',
				class: 'ck-heading_heading3'
			},
			{
				model: 'heading4',
				view: 'h4',
				title: 'Heading 4',
				class: 'ck-heading_heading4'
			},
			{
				model: 'heading5',
				view: 'h5',
				title: 'Heading 5',
				class: 'ck-heading_heading5'
			},
			{
				model: 'heading6',
				view: 'h6',
				title: 'Heading 6',
				class: 'ck-heading_heading6'
			}
		]
	},
	/*image: {
		toolbar: []
	},*/
	initialData:'',
	licenseKey: LICENSE_KEY,
	link: {
		addTargetToExternalLinks: true,
		defaultProtocol: 'https://',
		decorators: {
			toggleDownloadable: {
				mode: 'manual',
				label: 'Downloadable',
				attributes: {
					download: 'file'
				}
			}
		}
	},
	placeholder: 'Type or paste your content here!',
	table: {
		contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells']
	},
    translations: [translations]
};

export default editorConfig;