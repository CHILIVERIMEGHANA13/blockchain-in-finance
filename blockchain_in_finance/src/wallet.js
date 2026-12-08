const crypto = require("crypto");

function createWallet() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", {
    namedCurve: "secp256k1",
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" }
  });

  const address = crypto
    .createHash("sha256")
    .update(publicKey)
    .digest("hex")
    .slice(0, 40);

  return { address, publicKey, privateKey };
}

function signTransaction(transaction, privateKey) {
  const signer = crypto.createSign("SHA256");
  signer.update(JSON.stringify(transaction));
  signer.end();
  return signer.sign(privateKey, "hex");
}

function verifySignature(transaction, signature, publicKey) {
  try {
    const verifier = crypto.createVerify("SHA256");
    verifier.update(JSON.stringify(transaction));
    verifier.end();
    return verifier.verify(publicKey, signature, "hex");
  } catch {
    return false;
  }
}

module.exports = { createWallet, signTransaction, verifySignature };
