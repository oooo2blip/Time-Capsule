import CryptoJS from 'crypto-js'

export class EncryptionService {
  private static readonly KEY_SIZE = 256
  private static readonly ITERATIONS = 1000

  static generateKey(): string {
    return CryptoJS.lib.WordArray.random(32).toString()
  }

  static encrypt(data: string, key: string): string {
    const salt = CryptoJS.lib.WordArray.random(128 / 8)
    const keyDerived = CryptoJS.PBKDF2(key, salt, {
      keySize: this.KEY_SIZE / 32,
      iterations: this.ITERATIONS
    })
    
    const iv = CryptoJS.lib.WordArray.random(128 / 8)
    const encrypted = CryptoJS.AES.encrypt(data, keyDerived, {
      iv: iv,
      padding: CryptoJS.pad.Pkcs7,
      mode: CryptoJS.mode.CBC
    })

    return salt.toString() + iv.toString() + encrypted.toString()
  }

  static decrypt(encryptedData: string, key: string): string {
    const salt = CryptoJS.enc.Hex.parse(encryptedData.substr(0, 32))
    const iv = CryptoJS.enc.Hex.parse(encryptedData.substr(32, 32))
    const encrypted = encryptedData.substring(64)

    const keyDerived = CryptoJS.PBKDF2(key, salt, {
      keySize: this.KEY_SIZE / 32,
      iterations: this.ITERATIONS
    })

    const decrypted = CryptoJS.AES.decrypt(encrypted, keyDerived, {
      iv: iv,
      padding: CryptoJS.pad.Pkcs7,
      mode: CryptoJS.mode.CBC
    })

    return decrypted.toString(CryptoJS.enc.Utf8)
  }

  static hash(data: string): string {
    return CryptoJS.SHA256(data).toString()
  }

  static generateUUID(): string {
    return CryptoJS.lib.WordArray.random(16).toString()
  }
}

export default EncryptionService
