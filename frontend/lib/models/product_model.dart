String normalizeAssetPath(String path) {
  if (path.startsWith('http') || path.isEmpty) return path;
  return path.startsWith('assets/') ? path.substring('assets/'.length) : path;
}

class ProductModel {
  final String id;
  final String name;
  final String image; 
  final List<String> images; 
  final String category;
  final double price;
  final String description;
  final double discount;
  final double? discountedPrice;
  final String brand;
  final int stock;
  final bool isAvailable;
  final bool isDeleted;
  final String? label;

  // Rating & Reviews
  final double averageRating;
  final int numReviews;

  // Jewelry Specific
  final String? metalType;
  final String? purity;
  final String? weight;
  final String? stoneInfo;
  final double? makingCharge;
  final String? hallmark;
  final String? certification;
  final String? careInstructions;
  final String? authenticityInfo;

  final bool isFeatured;
  final bool isNewArrival;
  final bool isTrending;
  final bool isFlashSale;

  ProductModel({
    required this.id,
    required this.name,
    required this.image,
    this.images = const [],
    required this.category,
    required this.price,
    required this.description,
    this.discount = 0,
    this.discountedPrice,
    this.brand = '',
    this.stock = 0,
    this.isAvailable = true,
    this.isDeleted = false,
    this.label,
    this.averageRating = 5.0,
    this.numReviews = 0,
    this.metalType,
    this.purity,
    this.weight,
    this.stoneInfo,
    this.makingCharge,
    this.hallmark,
    this.certification,
    this.careInstructions,
    this.authenticityInfo,
    this.isFeatured = false,
    this.isNewArrival = false,
    this.isTrending = false,
    this.isFlashSale = false,
  });

  factory ProductModel.fromJson(Map<String, dynamic> json) {
    List<String> imagesList = [];
    if (json['images'] != null) {
      imagesList = List<String>.from(json['images']).map(normalizeAssetPath).where((u) => u.isNotEmpty).toList();
    }
    final primaryImg = normalizeAssetPath(json['imageUrl']?.toString() ?? json['image']?.toString() ?? '');
    final resolvedImg = primaryImg.isNotEmpty ? primaryImg : (imagesList.isNotEmpty ? imagesList.first : '');

    return ProductModel(
      id: json['_id']?.toString() ?? json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      image: resolvedImg,
      images: imagesList,
      category: json['category']?.toString() ?? 'Other',
      price: (json['price'] as num?)?.toDouble() ?? 0.0,
      description: json['description']?.toString() ?? '',
      discount: (json['discount'] as num?)?.toDouble() ?? 0.0,
      discountedPrice: (json['discountedPrice'] as num?)?.toDouble(),
      brand: json['brand']?.toString() ?? '',
      stock: (json['stock'] as num?)?.toInt() ?? 0,
      isAvailable: json['isAvailable'] ?? true,
      isDeleted: json['isDeleted'] ?? false,
      label: json['label']?.toString(),
      averageRating: (json['averageRating'] as num?)?.toDouble() ?? 5.0,
      numReviews: (json['numReviews'] as num?)?.toInt() ?? 0,
      metalType: json['metalType'],
      purity: json['purity'],
      weight: json['weight'],
      stoneInfo: json['stoneInfo'],
      makingCharge: (json['makingCharge'] as num?)?.toDouble(),
      hallmark: json['hallmark'],
      certification: json['certification'],
      careInstructions: json['careInstructions'],
      authenticityInfo: json['authenticityInfo'],
      isFeatured: json['isFeatured'] ?? false,
      isNewArrival: json['isNewArrival'] ?? false,
      isTrending: json['isTrending'] ?? false,
      isFlashSale: json['isFlashSale'] ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'imageUrl': image,
      'images': images,
      'category': category,
      'price': price,
      'description': description,
      'discount': discount,
      'discountedPrice': discountedPrice,
      'brand': brand,
      'stock': stock,
      'isAvailable': isAvailable,
      'isDeleted': isDeleted,
      'label': label,
      'averageRating': averageRating,
      'numReviews': numReviews,
      'metalType': metalType,
      'purity': purity,
      'weight': weight,
      'stoneInfo': stoneInfo,
      'makingCharge': makingCharge,
      'hallmark': hallmark,
      'certification': certification,
      'careInstructions': careInstructions,
      'authenticityInfo': authenticityInfo,
      'isFeatured': isFeatured,
      'isNewArrival': isNewArrival,
      'isTrending': isTrending,
      'isFlashSale': isFlashSale,
    };
  }

  double get effectivePrice {
    if (discountedPrice != null && discountedPrice! > 0 && discountedPrice! < price) {
      return discountedPrice!;
    }
    if (discount > 0 && price > 0) {
      return (price * (1 - discount / 100)).roundToDouble();
    }
    return price;
  }

  bool get isPurchaseable => !isDeleted && isAvailable && stock > 0;
}
