package com.mindora.app.core.network

import okhttp3.Interceptor
import okhttp3.Response
import java.io.IOException

/**
 * Exponential backoff retry interceptor for idempotent requests or transient gateway errors (502/503/504).
 */
class RetryInterceptor(
    private val maxRetries: Int = 2,
    private val initialBackoffMs: Long = 250L
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val request = chain.request()
        val isIdempotent = request.method.equals("GET", ignoreCase = true) ||
            request.method.equals("HEAD", ignoreCase = true)

        var attempt = 0
        var lastException: IOException? = null

        while (true) {
            try {
                val response = chain.proceed(request)
                val transientCode = response.code in setOf(502, 503, 504)
                if (!transientCode || !isIdempotent || attempt >= maxRetries) {
                    return response
                }
                response.close()
            } catch (e: IOException) {
                lastException = e
                if (!isIdempotent || attempt >= maxRetries) {
                    throw e
                }
            }

            attempt++
            val backoff = initialBackoffMs * (1L shl (attempt - 1))
            if (backoff > 0L) {
                try {
                    Thread.sleep(backoff)
                } catch (_: InterruptedException) {
                    Thread.currentThread().interrupt()
                    throw lastException ?: IOException("Retry interrupted")
                }
            }
        }
    }
}
