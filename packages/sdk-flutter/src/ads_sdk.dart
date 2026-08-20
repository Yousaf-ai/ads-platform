/// Ads Platform Flutter SDK.
///
/// Calls the platform's edge ad server from a Flutter app, signs each request
/// with the publisher's SDK secret (HMAC-SHA256), and exposes banner /
/// interstitial / rewarded ad APIs.
///
/// For production: implement the platform channels for SKAdNetwork and native
/// interstitial presentation. This is the Dart API surface.

import 'dart:convert';
import 'dart:typed_data';
import 'package:crypto/crypto.dart' as crypto;
import 'package:http/http.dart' as http;

class AdsClient {
  AdsClient({
    required this.endpoint,
    required this.sdkKey,
    required this.sdkSecret,
    required this.appId,
  });

  final String endpoint;
  final String sdkKey;
  final String sdkSecret;
  final String appId;

  Future<Map<String, dynamic>> loadAd(String placementId) async {
    final body = jsonEncode({
      'placement_id': placementId,
      'app_id': appId,
      'os': _detectOs(),
      'device': 'mobile',
    });
    final signature = _sign(sdkSecret, DateTime.now().millisecondsSinceEpoch, body);
    final res = await http.post(
      Uri.parse(endpoint),
      headers: {
        'content-type': 'application/json',
        'x-ads-sig': signature,
        'x-ads-key': sdkKey,
      },
      body: body,
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  String _sign(String secret, int timestamp, String body) {
    final hmac = crypto.Hmac(crypto.sha256, utf8.encode(secret));
    final digest = hmac.convert(utf8.encode('$timestamp:$body'));
    return 't=$timestamp:v1=${digest}';
  }

  String _detectOs() {
    return defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android';
  }
}
