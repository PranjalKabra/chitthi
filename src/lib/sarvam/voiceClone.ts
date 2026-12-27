const SARVAM_CREATE_VOICE_URL = "https://api.sarvam.ai/voices/create";
const SARVAM_CLONE_TTS_URL = "https://api.sarvam.ai/voices/clone";

export async function createSavedVoice(input : {
    audioBlob : Blob;
    filename : string;
    name : string;
    languageCode : string;
}): Promise<{voiceId : string}>{
    const apiKey = process.env.SARVAM_API_KEY?.trim();
    if(!apiKey){
        throw new Error("Missing sarvam API key in .env.local (restart npm run dev).");
    }

    const form = new FormData();
    form.append("file", input.audioBlob, input.filename);
    form.append("name", input.name.slice(0, 40));
    form.append("language", input.languageCode || "en-IN");
    form.append("remove_background_noise", "true");

    const res = await fetch(SARVAM_CREATE_VOICE_URL, {
        method: "POST",
        headers: { "api-subscription-key": apiKey },
        body: form,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const msg =
        data?.error?.message || data?.message || `Voice create failed (${res.status})`;
        throw new Error(msg);
    }

    const voiceId = data?.data?.voice_id;
    if (!voiceId) {
        throw new Error("Sarvam did not return a voice_id.");
    }

    return { voiceId: String(voiceId) };
}

export async function synthesizeWithClonedVoice(input: {
  voiceId: string;
  text: string;
  languageCode?: string;
}): Promise<{ audioBase64: string }> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing SARVAM_API_KEY in .env.local (restart npm run dev).");
  }

  // Voice cloning REST supports up to 1,000 chars per call
  const cleanText = input.text.trim().slice(0, 950);
  if (!cleanText) throw new Error("No letter text to speak.");

  // /voices/clone expects multipart/form-data (FormData), NOT application/json!
  const form = new FormData();
  form.append("voice_id", input.voiceId); // send ONLY voice_id (never ref_audio together!)
  form.append("text", cleanText);
  form.append("language_code", input.languageCode || "en-IN");

  const res = await fetch(SARVAM_CLONE_TTS_URL, {
    method: "POST",
    headers: {
      // Do NOT set Content-Type manually — FormData adds the multipart boundary!
      "api-subscription-key": apiKey,
    },
    body: form,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data?.error?.message || data?.message || `Voice clone failed (${res.status})`;
    throw new Error(msg);
  }

  // Handle nested `data.audio` as well as flat `audio` / `audios[0]`
  const audioBase64 = data?.data?.audio ?? data?.audio ?? data?.audios?.[0];
  if (!audioBase64) {
    throw new Error("Voice cloning returned no audio.");
  }

  return { audioBase64: String(audioBase64) };
}