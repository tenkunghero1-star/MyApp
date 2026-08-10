import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

// ⚠️ อย่าลืมเปลี่ยน 192.168.1.XX เป็น IP Address เครื่องคอมพิวเตอร์ของคุณนะครับ
const API_URL = "http://192.168.1.117/waterapi/api.php";

// --- Types ---
type TempData = { id: string; temperature: string; measured_at: string };
type LevelData = { id: string; water_level: string; measured_at: string };
type PhData = { id: string; ph_value: string; measured_at: string };

export default function App() {
  const [tempData, setTempData] = useState<TempData[]>([]);
  const [levelData, setLevelData] = useState<LevelData[]>([]);
  const [phData, setPhData] = useState<PhData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // 👈 เพิ่ม State สำหรับการดึงเพื่อรีเฟรช

  // 👈 แยกฟังก์ชันดึงข้อมูลออกมา เพื่อให้เรียกใช้ซ้ำได้
  const fetchData = async () => {
    try {
      const [tempRes, levelRes, phRes] = await Promise.all([
        fetch(`${API_URL}?type=temp`),
        fetch(`${API_URL}?type=level`),
        fetch(`${API_URL}?type=ph`),
      ]);

      const tempJson = await tempRes.json();
      const levelJson = await levelRes.json();
      const phJson = await phRes.json();

      setTempData(tempJson);
      setLevelData(levelJson);
      setPhData(phJson);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false); // ปิดแอนิเมชันรีเฟรชเมื่อโหลดเสร็จ
    }
  };

  useEffect(() => {
    // โหลดข้อมูลครั้งแรก
    fetchData();

    // 👈 ตั้งเวลาให้ดึงข้อมูลอัตโนมัติ (Polling) ทุกๆ 5 วินาที (5000 มิลลิวินาที)
    // หากต้องการให้อัปเดตช้าหรือเร็วขึ้น สามารถปรับตัวเลข 5000 ได้เลยครับ
    const interval = setInterval(() => {
      fetchData();
    }, 5000);

    // เคลียร์ interval ทิ้งเมื่อ component ถูกปิด (ป้องกัน memory leak)
    return () => clearInterval(interval);
  }, []);

  // 👈 ฟังก์ชันสำหรับการดึงหน้าจอลงเพื่อรีเฟรช (Pull-to-refresh)
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, []);

  // ฟังก์ชันตัวช่วยสำหรับประเมินค่า pH
  const getPhStatus = (phValue: string) => {
    if (!phValue) return { text: "", color: "#1976D2" };
    const ph = parseFloat(phValue);
    if (isNaN(ph)) return { text: "", color: "#1976D2" };

    if (ph < 7) {
      return { text: "(เป็นกรด)", color: "#E53935" };
    } else if (ph > 7) {
      return { text: "(เป็นเบส/ด่าง)", color: "#00897B" };
    } else {
      return { text: "(เป็นกลาง)", color: "#43A047" };
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1976D2" />
        <Text style={styles.loadingText}>กำลังโหลดข้อมูล...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        // 👈 เพิ่ม RefreshControl ตรงนี้ เพื่อให้ดึงหน้าจอเพื่ออัปเดตได้แบบในแอปทั่วไป
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#1976D2"]}
          />
        }
      >
        <Text style={styles.sectionHeader}>ประวัติสถานะน้ำ</Text>

        {tempData.map((tempItem, index) => {
          const levelItem = levelData[index];
          const phItem = phData[index];
          const status = getPhStatus(phItem?.ph_value || "");

          return (
            <View key={`record-${tempItem.id || index}`} style={styles.card}>
              <View style={styles.dateContainer}>
                <Text style={styles.dateLabel}>เวลาบันทึก:</Text>
                <Text style={styles.date}>{tempItem.measured_at}</Text>
              </View>

              <Text style={styles.title}>
                อุณหภูมิ: {tempItem.temperature} °C
              </Text>

              {levelItem && (
                <Text style={styles.title}>
                  ระดับน้ำ: {levelItem.water_level} เมตร
                </Text>
              )}

              {phItem && (
                <Text style={styles.title}>
                  ค่า pH: {phItem.ph_value}{" "}
                  <Text style={{ fontSize: 16, color: status.color }}>
                    {status.text}
                  </Text>
                </Text>
              )}
            </View>
          );
        })}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// --- สไตล์คงเดิมครับ ---
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#E3F2FD",
  },
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#E3F2FD",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E3F2FD",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#1976D2",
    fontWeight: "600",
  },
  sectionHeader: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0D47A1",
    marginBottom: 16,
    marginTop: 10,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: "#2196F3",
    elevation: 3,
    shadowColor: "#0D47A1",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  dateContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
    paddingBottom: 8,
    marginBottom: 10,
    alignItems: "center",
  },
  dateLabel: {
    fontSize: 14,
    color: "#757575",
    marginRight: 6,
  },
  date: {
    fontSize: 14,
    color: "#1976D2",
    fontWeight: "bold",
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#424242",
    marginBottom: 6,
  },
});
