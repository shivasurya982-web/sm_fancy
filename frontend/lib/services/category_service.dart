import 'api_service.dart';

class CategoryService {
  static List<dynamic> _cachedCategories = [];
  static DateTime? _lastFetchTime;
  static const Duration _cacheDuration = Duration(seconds: 30);

  static List<dynamic> get cachedCategories => _cachedCategories;

  static void invalidateCache() {
    _cachedCategories = [];
    _lastFetchTime = null;
  }

  static Future<List<dynamic>> fetchCategories({bool forceRefresh = false}) async {
    if (!forceRefresh &&
        _cachedCategories.isNotEmpty &&
        _lastFetchTime != null &&
        DateTime.now().difference(_lastFetchTime!) < _cacheDuration) {
      return _cachedCategories;
    }

    final response = await ApiService.get('/categories');
    if (response is List) {
      _cachedCategories = response;
      _lastFetchTime = DateTime.now();
    } else {
      _cachedCategories = [];
    }
    return _cachedCategories;
  }

  static Future<void> addCategory(String name, String? image) async {
    await ApiService.post('/categories', {
      'name': name,
      'image': image ?? '',
    });
    invalidateCache();
  }

  static Future<void> updateCategory(String id, String name, String? image) async {
    await ApiService.put('/categories/$id', {
      'name': name,
      'image': image ?? '',
    });
    invalidateCache();
  }

  static Future<void> deleteCategory(String id) async {
    await ApiService.delete('/categories/$id');
    invalidateCache();
  }
}
