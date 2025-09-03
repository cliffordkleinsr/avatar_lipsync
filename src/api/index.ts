import { action } from "@solidjs/router";

export const chatAction = action(async (formData: FormData) => {
	const message = formData.get("message") as string;

	const body = {
		model: "Zyphra/Zonos-v0.1-transformer",
		input: message,
		voice: "voice_1756797300_b77856e5",
		speed: 1.0,
		language: "en-us",
		emotion: {
			happiness: 1.0,
		},
		response_format: "mp3",
	};
	const response = await fetch("http://localhost:8000/v1/audio/speech", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify(body),
	});
	if (!response.ok) {
		throw new Error(`TTS request failed: ${response.statusText}`);
	}
	const arrayBuffer = await response.arrayBuffer();
	const blob = new Blob([arrayBuffer], { type: "audio/mpeg" });
	const audioUrl = URL.createObjectURL(blob);
	return audioUrl;
}, "chat");
