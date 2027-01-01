/*
 * Models used by AI features, see ai.js.
 *
 * url: address of ONNX file. To host a model yourself, put the file on your server and change url here, or at run time
 *      in window.AppConfig.ai_models (relative address is resolved from the page).
 * size, sha256: file is used only if both match, so content of external file can not change later.
 * host: shown to user, who is asked before the first download. Null if file is part of the app, then nothing is asked.
 */
export default {
	//Real-ESRGAN general x4v3 (https://github.com/xinntao/Real-ESRGAN, BSD-3-Clause, see models/LICENSE-realesr.txt),
	//16 bit weights. Input: RGB 0-1 of any size. Output: 4 times bigger.
	upscale: {
		url: new URL('./models/realesr-general-x4v3.onnx', import.meta.url).href,
		size: 2452487,
		sha256: '2320f29a244ab02758a81283d627d9d86f4f7621da18f3ff51f48ceff4856a8a',
		host: null,
		output: 'output',
		scale: 4,
	},
};
