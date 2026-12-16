package ai.nodemode.formvis

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.io.File
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.spec.GCMParameterSpec

/**
 * The 32-byte key the engine seals API keys with on the device (backend/app/services/secrets.py). It is kept in
 * noBackupFilesDir wrapped with AES-GCM by a key that never leaves the Android Keystore, so the sealed key files are
 * unreadable without this device's Keystore. Made once on first start.
 */
object SecretKey {
    private const val STORE = "AndroidKeyStore"
    private const val ALIAS = "formvis-secrets"
    private const val FILE = "secrets-key.wrapped"

    private fun wrapping(): javax.crypto.SecretKey {
        val store = KeyStore.getInstance(STORE).apply { load(null) }
        (store.getKey(ALIAS, null) as? javax.crypto.SecretKey)?.let { return it }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE)
        gen.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return gen.generateKey()
    }

    private fun unwrap(key: javax.crypto.SecretKey, held: ByteArray): ByteArray? = runCatching {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, held.copyOfRange(0, 12)))
        cipher.doFinal(held.copyOfRange(12, held.size))
    }.getOrNull()?.takeIf { it.size == 32 }

    fun dataKey(context: Context): ByteArray {
        val file = File(context.noBackupFilesDir, FILE)
        val key = wrapping()
        if (file.isFile) unwrap(key, file.readBytes())?.let { return it }
        val made = ByteArray(32).also { SecureRandom().nextBytes(it) }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key)
        file.writeBytes(cipher.iv + cipher.doFinal(made))
        return made
    }
}
