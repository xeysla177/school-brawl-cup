import { json, getEnv, getRegistrationOpen, adminError } from "../../shared/lib.js";

export async function onRequest({ env: runtimeEnv }) {
  try {
    const env = getEnv(runtimeEnv);
    const registrationOpen = await getRegistrationOpen(env);
    return json(200, { registrationOpen });
  } catch (error) {
    return adminError(error);
  }
}
