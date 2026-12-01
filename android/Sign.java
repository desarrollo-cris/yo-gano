import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Collections;

public class Sign {
    public static void main(String[] args) throws Exception {
        char[] password = args[3].toCharArray();
        KeyStore store = KeyStore.getInstance("PKCS12");
        try (FileInputStream input = new FileInputStream(args[2])) { store.load(input,password); }
        PrivateKey privateKey = (PrivateKey) store.getKey("yogano",password);
        X509Certificate cert = (X509Certificate) store.getCertificate("yogano");
        ApkSigner.SignerConfig signer = new ApkSigner.SignerConfig.Builder("yogano",privateKey,Collections.singletonList(cert)).build();
        File input = new File(args[0]), output = new File(args[1]);
        new ApkSigner.Builder(Collections.singletonList(signer)).setInputApk(input).setOutputApk(output).setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true).build().sign();
        ApkVerifier.Result result = new ApkVerifier.Builder(output).build().verify();
        System.out.println("Verified: " + result.isVerified() + " v2=" + result.isVerifiedUsingV2Scheme() + " v3=" + result.isVerifiedUsingV3Scheme());
        if (!result.isVerified()) throw new IllegalStateException(result.getAllErrors().toString());
    }
}
