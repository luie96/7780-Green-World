# 导入必要的模块
from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import os

# 初始化 Flask 应用
app = Flask(__name__)
# 配置跨域：允许所有前端域名请求（开发环境，生产环境可指定具体域名）
CORS(app)

# 定义 JSON 数据文件路径（确保和 app.py 同目录下有 product-data.json）
PRODUCT_DATA_FILE = os.path.join(os.path.dirname(__file__), "product-data.json")

# 读取 JSON 数据的工具函数（避免重复代码）
def load_product_data():
    try:
        with open(PRODUCT_DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {"products": [], "categories": []}
    except json.JSONDecodeError:
        return {"products": [], "categories": []}

# 接口 1：获取所有商品数据和分类数据
@app.route('/api/products', methods=['GET'])
def get_all_products():
    data = load_product_data()
    return jsonify({
        "status": "success",
        "data": data
    }), 200

# 接口 2：商品筛选接口（按分类、品相、价格排序）
@app.route('/api/products/filter', methods=['GET'])
def filter_products():
    data = load_product_data()
    products = data.get("products", [])
    
    # 1. 获取前端传递的筛选参数（无参数则返回全部商品）
    category = request.args.get('category', default="", type=str)
    condition = request.args.get('condition', default="", type=str)
    sort_by = request.args.get('sort_by', default="eco-impact", type=str)
    
    # 2. 执行筛选：按分类筛选
    if category and category != "":
        products = [p for p in products if p.get("category") == category]
    
    # 3. 执行筛选：按品相筛选
    if condition and condition != "":
        products = [p for p in products if p.get("condition") == condition]
    
    # 4. 执行排序
    if sort_by == "price-low":
        # 价格从低到高
        products.sort(key=lambda x: x.get("price", 0))
    elif sort_by == "price-high":
        # 价格从高到低
        products.sort(key=lambda x: x.get("price", 0), reverse=True)
    elif sort_by == "condition":
        # 品相从好到差（A > B > C）
        condition_order = {"A": 3, "B": 2, "C": 1}
        products.sort(key=lambda x: condition_order.get(x.get("condition", ""), 0), reverse=True)
    else:
        # 默认：环保影响（碳减排从高到低）
        products.sort(key=lambda x: x.get("carbon_reduced", 0), reverse=True)
    
    # 5. 返回筛选结果
    return jsonify({
        "status": "success",
        "count": len(products),
        "data": products
    }), 200

# 接口 3：获取单个商品详情（按商品 ID）
@app.route('/api/products/<int:product_id>', methods=['GET'])
def get_single_product(product_id):
    data = load_product_data()
    products = data.get("products", [])
    
    # 查找对应 ID 的商品
    product = next((p for p in products if p.get("id") == product_id), None)
    
    if product:
        return jsonify({
            "status": "success",
            "data": product
        }), 200
    else:
        return jsonify({
            "status": "error",
            "message": "Product not found"
        }), 404

# 接口 4：模拟添加商品到环保购物篮（返回累计环保数据）
@app.route('/api/eco-basket/add', methods=['POST'])
def add_to_eco_basket():
    # 获取前端传递的商品 ID 列表
    request_data = request.get_json()
    product_ids = request_data.get("product_ids", [])
    
    if not isinstance(product_ids, list):
        return jsonify({
            "status": "error",
            "message": "product_ids must be a list"
        }), 400
    
    data = load_product_data()
    products = data.get("products", [])
    
    # 计算累计环保数据和购物篮商品
    basket_products = []
    total_water = 0
    total_carbon = 0
    
    for product_id in product_ids:
        product = next((p for p in products if p.get("id") == product_id), None)
        if product:
            basket_products.append(product)
            total_water += product.get("water_saved", 0)
            total_carbon += product.get("carbon_reduced", 0)
    
    # 返回结果
    return jsonify({
        "status": "success",
        "basket_count": len(basket_products),
        "total_impact": {
            "water_saved": total_water,
            "carbon_reduced": total_carbon
        },
        "basket_products": basket_products
    }), 200

# 启动 Flask 服务
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)