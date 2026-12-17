import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../models/product_model.dart';
import '../services/product_service.dart';
import '../config/theme.dart';
import '../widgets/product_card.dart';
import 'product_details_screen.dart';

class CategoryProductsScreen extends StatefulWidget {
  final String category;

  const CategoryProductsScreen({super.key, required this.category});

  @override
  State<CategoryProductsScreen> createState() => _CategoryProductsScreenState();
}

class _CategoryProductsScreenState extends State<CategoryProductsScreen> {
  List<ProductModel> _products = [];
  bool _isLoading = false;
  String? _loadError;

  @override
  void initState() {
    super.initState();
    _loadProducts();
  }

  Future<void> _loadProducts() async {
    setState(() {
      _isLoading = true;
      _loadError = null;
    });
    try {
      final list = await ProductService.fetchProducts(category: widget.category, forceRefresh: true);
      if (mounted) setState(() => _products = list);
    } catch (e) {
      if (mounted) setState(() => _loadError = e.toString());
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final double screenWidth = MediaQuery.of(context).size.width;
    final bool isNarrow = screenWidth < 360;

    return Scaffold(
      backgroundColor: AppTheme.deepCharcoal,
      appBar: AppBar(
        title: Text(widget.category.toUpperCase(), style: Theme.of(context).textTheme.labelSmall?.copyWith(letterSpacing: 4)),
        leading: IconButton(icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20), onPressed: () => Navigator.pop(context)),
      ),
      body: Container(
        decoration: AppTheme.filigreeBackground(),
        child: Column(
          children: [
            Padding(
              padding: EdgeInsets.fromLTRB(isNarrow ? 16 : 24, 12, isNarrow ? 16 : 24, 20),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                height: 52,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.05),
                  borderRadius: BorderRadius.circular(100),
                  border: Border.all(color: AppTheme.glassBorder),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.search_outlined, color: AppTheme.coolGrey, size: 18),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'SEARCH IN ${widget.category.toUpperCase()}...', 
                        maxLines: 1, 
                        overflow: TextOverflow.ellipsis, 
                        style: const TextStyle(color: AppTheme.coolGrey, fontSize: 10, letterSpacing: 1),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            Expanded(
              child: RefreshIndicator(
                onRefresh: _loadProducts,
                color: AppTheme.brushedPlatinum,
                backgroundColor: AppTheme.matteBlack,
                child: _isLoading
                    ? const Center(child: CircularProgressIndicator(color: AppTheme.brushedPlatinum))
                    : _products.isEmpty
                        ? ListView(
                            children: [
                              const SizedBox(height: 80),
                              _buildEmptyState(),
                              if (_loadError != null)
                                Padding(
                                  padding: const EdgeInsets.only(top: 12),
                                  child: TextButton.icon(
                                    onPressed: _loadProducts,
                                    icon: const Icon(Icons.refresh_rounded, color: AppTheme.brushedPlatinum, size: 18),
                                    label: const Text('RETRY', style: TextStyle(color: AppTheme.brushedPlatinum)),
                                  ),
                                ),
                            ],
                          )
                        : Builder(
                            builder: (context) {
                              final double gridWidth = MediaQuery.of(context).size.width;
                              final int crossAxisCount = gridWidth > 600 ? 3 : 2;
                              final double aspectRatio = gridWidth < 360 ? 0.55 : (gridWidth < 400 ? 0.60 : 0.64);
                              return GridView.builder(
                                padding: EdgeInsets.symmetric(horizontal: isNarrow ? 16 : 24, vertical: 0),
                                itemCount: _products.length,
                                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                                  crossAxisCount: crossAxisCount,
                                  childAspectRatio: aspectRatio,
                                  crossAxisSpacing: isNarrow ? 12 : 16,
                                  mainAxisSpacing: isNarrow ? 12 : 16,
                                ),
                                itemBuilder: (ctx, idx) {
                                  return ProductCard(
                                    product: _products[idx],
                                    onTap: () => Navigator.push(
                                      context,
                                      MaterialPageRoute(builder: (_) => ProductDetailsScreen(product: _products[idx])),
                                    ).then((_) => _loadProducts()),
                                  ).animate().fadeIn(delay: (idx % 10 * 50).ms).scale(begin: const Offset(0.95, 0.95), curve: Curves.easeOut);
                                },
                              );
                            },
                          ),
              ),
            ),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: const [
          Icon(Icons.inventory_2_outlined, size: 60, color: Colors.white10),
          SizedBox(height: 24),
          Text('NO PRODUCTS FOUND', style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 2, fontSize: 14, color: AppTheme.polishedSilver)),
          SizedBox(height: 8),
          Text('Check back soon for new items.', style: TextStyle(color: AppTheme.coolGrey, fontSize: 12)),
        ],
      ),
    );
  }
}
