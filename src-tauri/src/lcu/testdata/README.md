# TLS test certificates

Throwaway certificates for `lcu/client.rs` tests, shaped like the League client's: `ca.pem` is a
version 1 authority without extensions (like Riot's "LoL Game Engineering Certificate
Authority"), `leaf.p12` holds a certificate it signs for `127.0.0.1` and `localhost` (`CN=rclient`)
with its key, and `impostor.p12` a self-signed certificate for the same address. The PKCS#12
password is `test`. They protect nothing: the tests check that the app accepts the first server
and refuses the second, on Linux (OpenSSL) and on the Windows CI runner (SChannel).
