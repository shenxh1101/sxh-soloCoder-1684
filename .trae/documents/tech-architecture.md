## 1. 架构设计

```mermaid
graph TD
    A["浏览器客户端 (React SPA)"] --> B["状态管理层 (Zustand)"]
    B --> C["本地数据持久化 (localStorage)"]
    A --> D["UI 组件层"]
    D --> D1["仪表盘组件"]
    D --> D2["车辆档案组件"]
    D --> D3["油耗管理组件"]
    D --> D4["维修管理组件"]
    D --> D5["统计报表组件"]
    D --> D6["图表组件 (Recharts)"]
    D --> D7["时间线组件"]
```

## 2. 技术说明

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **样式方案**：Tailwind CSS@3
- **状态管理**：Zustand（轻量级状态管理）
- **数据持久化**：localStorage（前端本地存储，无需后端服务）
- **图表库**：Recharts（React 图表库，支持折线图、柱状图）
- **图标库**：Lucide React
- **路由**：React Router DOM@6
- **日期处理**：date-fns

## 3. 路由定义

| 路由 | 页面 | 用途 |
|-------|------|------|
| / | 仪表盘 | 首页总览、关键指标、保养提醒 |
| /vehicles | 车辆列表 | 车辆档案管理 |
| /vehicles/:id | 车辆详情 | 单车档案、油耗趋势、维修时间线 |
| /fuel | 油耗管理 | 加油记录、油耗趋势图 |
| /maintenance | 维修管理 | 维修记录、维修申请 |
| /reports | 统计报表 | 油耗排名、费用排名、成本汇总 |
| /settings | 系统设置 | 保养提醒参数设置 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    VEHICLE ||--o{ FUEL_RECORD : has
    VEHICLE ||--o{ MAINTENANCE_RECORD : has
    VEHICLE ||--|| MAINTENANCE_SETTING : has

    VEHICLE {
        string id PK
        string plateNumber "车牌号"
        string model "车型"
        number initialMileage "初始里程数"
        number currentMileage "当前里程数"
        string driverName "所属司机"
        string driverPhone "司机电话"
        Date createdAt "创建时间"
    }

    FUEL_RECORD {
        string id PK
        string vehicleId FK
        Date date "加油日期"
        number liters "加油量(升)"
        number amount "加油金额(元)"
        number mileage "当前里程数(公里)"
        number fuelConsumption "百公里油耗(L/100km)"
        string notes "备注"
        Date createdAt "创建时间"
    }

    MAINTENANCE_RECORD {
        string id PK
        string vehicleId FK
        Date date "维修日期"
        string type "维修类型:常规保养/故障维修/轮胎更换/其他"
        string description "故障描述"
        string workshop "维修厂名称"
        number cost "维修费用(元)"
        number mileage "维修后里程数"
        string notes "备注"
        Date createdAt "创建时间"
    }

    MAINTENANCE_SETTING {
        string id PK
        string vehicleId FK
        number intervalKm "保养间隔里程(公里)"
        number lastMaintenanceKm "上次保养里程"
        boolean enabled "是否启用提醒"
    }
```

### 4.2 初始化 Mock 数据

应用启动时自动注入以下示例数据：
- 5 辆车辆档案（不同车型、司机）
- 每辆车 6-10 条加油记录（近 3 个月）
- 每辆车 2-4 条维修记录
- 默认保养间隔设置为 5000 公里

## 5. 核心业务逻辑

### 5.1 百公里油耗计算
公式：`(本次加油量 / (本次里程 - 上次里程)) * 100`
- 首次加油记录无法计算油耗，标记为基准记录
- 异常值检测（如油耗 > 30L/100km 或 < 3L/100km）给出警告提示

### 5.2 保养提醒逻辑
- `下次保养里程 = 上次保养里程 + 保养间隔`
- `剩余保养里程 = 下次保养里程 - 当前里程`
- 剩余里程 ≤ 500 公里：黄色警告
- 剩余里程 ≤ 0 公里：红色警告，立即保养

### 5.3 月度统计逻辑
- 按自然月筛选数据
- 总油耗 = 当月所有加油记录金额之和
- 总维修费用 = 当月所有维修记录费用之和
- 单车百公里油耗 = 当月总加油量 / (当月最后里程 - 当月最初里程) * 100

