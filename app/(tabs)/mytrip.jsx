import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import StartNewTripCard from '../../components/MyTrips/StartNewTripCard';
import { auth, db } from '../../configs/FirebaseConfig';
import { Colors } from '../../constants/Colors';
import { CreateTripContext, defaultTripData } from '../../context/CreateTripContext';

export default function Mytrip() {
  const router = useRouter();
  const { setTripData } = useContext(CreateTripContext);
  const [userTrips, setUserTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleStartNewTrip = () => {
    // Context'i temizle - yeni seyahat için
    setTripData(defaultTripData);
    router.push('/create-trip/search-place');
  };

  useEffect(() => {
    if (!auth.currentUser || !db) {
      setLoading(false);
      return;
    }

    // Firebase'den kullanıcının seyahatlerini çek
    const tripsRef = collection(db, 'trips');
    const q = query(
      tripsRef,
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const trips = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          trips.push({
            id: doc.id,
            ...data,
            // Firestore timestamp'lerini Date'e dönüştür
            startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(data.startDate),
            endDate: data.endDate?.toDate ? data.endDate.toDate() : new Date(data.endDate),
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          });
        });
        setUserTrips(trips);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching trips:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const formatDate = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return dateObj.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatBudget = (amount) => {
    if (!amount) return '';
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const renderTripCard = ({ item }) => (
    <TouchableOpacity
      style={{
        backgroundColor: Colors.WHITE,
        borderRadius: 20,
        marginBottom: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
      onPress={() => {
        // TODO: Trip detay sayfasına yönlendir
        console.log('Trip selected:', item.id);
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: 'outfit-bold', fontSize: 20, color: Colors.PRIMARY, marginBottom: 5 }}>
            {item.tripName}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
            <Ionicons name="location" size={16} color={Colors.GRAY} />
            <Text style={{ fontFamily: 'outfit', fontSize: 14, color: Colors.GRAY, marginLeft: 5 }}>
              {item.selectedPlace?.name || 'Bilinmeyen Yer'}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={24} color={Colors.GRAY} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 15 }}>
        {item.startDate && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="calendar-outline" size={16} color={Colors.PRIMARY} />
            <Text style={{ fontFamily: 'outfit', fontSize: 12, color: Colors.PRIMARY, marginLeft: 5 }}>
              {formatDate(item.startDate)}
            </Text>
          </View>
        )}
        {item.duration && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="time-outline" size={16} color={Colors.PRIMARY} />
            <Text style={{ fontFamily: 'outfit', fontSize: 12, color: Colors.PRIMARY, marginLeft: 5 }}>
              {item.duration} gün
            </Text>
          </View>
        )}
        {item.travelers && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="people-outline" size={16} color={Colors.PRIMARY} />
            <Text style={{ fontFamily: 'outfit', fontSize: 12, color: Colors.PRIMARY, marginLeft: 5 }}>
              {item.travelers} kişi
            </Text>
          </View>
        )}
      </View>

      {item.budget && (
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E5E7EB' }}>
          <Ionicons name="wallet-outline" size={18} color={Colors.PRIMARY} />
          <Text style={{ fontFamily: 'outfit-medium', fontSize: 16, color: Colors.PRIMARY, marginLeft: 8 }}>
            {formatBudget(item.budget)}
          </Text>
        </View>
      )}

      {item.interests && item.interests.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 10 }}>
          {item.interests.slice(0, 3).map((interest, index) => (
            <View
              key={index}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                backgroundColor: '#F0F9FF',
                borderRadius: 12,
              }}
            >
              <Text style={{ fontFamily: 'outfit', fontSize: 11, color: Colors.PRIMARY }}>
                {interest}
              </Text>
            </View>
          ))}
          {item.interests.length > 3 && (
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                backgroundColor: '#F0F9FF',
                borderRadius: 12,
              }}
            >
              <Text style={{ fontFamily: 'outfit', fontSize: 11, color: Colors.PRIMARY }}>
                +{item.interests.length - 3}
              </Text>
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: Colors.WHITE }}>
      <View
        style={{
          padding: 25,
          paddingTop: 55,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ fontFamily: 'outfit-bold', fontSize: 35, color: Colors.PRIMARY }}>
          My Trips
        </Text>
        <TouchableOpacity onPress={handleStartNewTrip}>
          <Ionicons name="add-circle" size={50} color={Colors.PRIMARY} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={Colors.PRIMARY} />
          <Text style={{ fontFamily: 'outfit', color: Colors.GRAY, marginTop: 10 }}>
            Seyahatler yükleniyor...
          </Text>
        </View>
      ) : userTrips.length === 0 ? (
        <ScrollView style={{ flex: 1 }}>
          <StartNewTripCard />
        </ScrollView>
      ) : (
        <FlatList
          data={userTrips}
          keyExtractor={(item) => item.id}
          renderItem={renderTripCard}
          contentContainerStyle={{ padding: 25, paddingTop: 0 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}