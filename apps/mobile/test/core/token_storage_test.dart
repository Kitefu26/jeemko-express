import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/storage/token_storage.dart';

void main() {
  test(
    'l’abstraction de stockage de jetons est testable sans plateforme',
    () async {
      final storage = InMemoryTokenStorage();

      await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
      expect(await storage.readAccessToken(), 'access');
      expect(await storage.readRefreshToken(), 'refresh');

      await storage.clear();
      expect(await storage.readAccessToken(), isNull);
      expect(await storage.readRefreshToken(), isNull);
    },
  );
}
