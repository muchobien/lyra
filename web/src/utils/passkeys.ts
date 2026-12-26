export async function signWithPasskey(options: unknown) {
  const credential = await navigator.credentials
    .get({
      publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(
        options as PublicKeyCredentialRequestOptionsJSON,
      ),
    })
    .catch((error: Error) => {
      if (error.name === "NotAllowedError") {
        throw new Error("The passkey wasn't confirmed. Try again.");
      }
      throw error;
    });
  return (credential as PublicKeyCredential).toJSON();
}
