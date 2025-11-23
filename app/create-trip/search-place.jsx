import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation, useRouter } from 'expo-router';
import { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ImageBackground, Linking, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Colors } from '../../constants/Colors';
import { CreateTripContext } from './../../context/CreateTripContext';
export default function SearchPlace() {
  const navigation = useNavigation();
  const {tripData,setTripData}=useContext(CreateTripContext);
  const [searchText, setSearchText] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const router = useRouter();

  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      headerTransparent: true,
      headerTitle: 'Search Place',
    });

    console.log(tripData);
  }, [tripData, navigation]);

  // 🔹 Yer arama (autocomplete) - OpenStreetMap Nominatim API
  const searchPlaces = async (text) => {
    if (text.length < 2) {
      setPredictions([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          text
        )}&format=json&limit=8&addressdetails=1&extratags=1&namedetails=1&countrycodes=tr&accept-language=tr`,
        {
          headers: {
            'User-Agent': 'YolArkadasim/1.0', // Nominatim için gerekli
          },
        }
      );
      const data = await response.json();

      if (Array.isArray(data)) {
        // Nominatim sonuçlarını Google Places formatına benzer şekilde dönüştür
        const formattedPredictions = data.map((place) => ({
          place_id: place.place_id || place.osm_id,
          description: place.display_name,
          structured_formatting: {
            main_text: place.name || place.display_name?.split(',')[0] || 'Unknown',
            secondary_text: place.display_name?.split(',').slice(1).join(',').trim() || '',
          },
          lat: parseFloat(place.lat),
          lon: parseFloat(place.lon),
          address: place.address,
        }));
        setPredictions(formattedPredictions);
      } else {
        setPredictions([]);
      }
    } catch (error) {
      console.log('Nominatim API hatası:', error);
      setPredictions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (text) => {
    setSearchText(text);
    searchPlaces(text);
  };

  // 🔹 Seçilen yerin detaylarını çek - OpenStreetMap Nominatim API
  const fetchPlaceDetails = async (placeId, lat, lon) => {
    try {
      // Reverse geocoding ile detaylı bilgi al
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&extratags=1&namedetails=1&accept-language=tr`,
        {
          headers: {
            'User-Agent': 'YolArkadasim/1.0',
          },
        }
      );
      const place = await response.json();

      if (place) {
        // OpenStreetMap URL oluştur
        const osmUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}&zoom=15`;

        const details = {
          name: place.name || place.address?.name || place.display_name?.split(',')[0] || 'Unknown Place',
          address: place.display_name || `${place.address?.road || ''}, ${place.address?.city || place.address?.town || place.address?.village || ''}`.trim(),
          coordinates: {
            lat: parseFloat(lat),
            lon: parseFloat(lon),
          },
          url: osmUrl,
          rating: null, // OpenStreetMap'te rating yok
          totalReviews: null,
          isOpenNow: null, // OpenStreetMap'te açılış saatleri yok
          photoUrl: null, // OpenStreetMap'te fotoğraf yok, alternatif olarak Unsplash kullanılabilir
        };

        setSelectedPlace(details);
        console.log('📍 Detaylı yer bilgisi:', details);
      }
    } catch (error) {
      console.log('Yer detayları alınamadı:', error);
    }
  };

  const selectPlace = (prediction) => {
    setSearchText(prediction.description);
    setPredictions([]);
    fetchPlaceDetails(prediction.place_id, prediction.lat, prediction.lon);
  };

  // Seçilen yeri context'e kaydet ve tarih seçimine geç
  const handlePlaceSelection = () => {
    if (!selectedPlace) {
      Alert.alert('Hata', 'Lütfen bir yer seçin');
      return;
    }

    console.log('📍 Yer seçildi:', selectedPlace);

    // Seyahat verilerini güncelle
    const updatedTripData = {
      ...tripData,
      selectedPlace: selectedPlace,
    };
    
    console.log('💾 Context güncelleniyor:', updatedTripData);
    setTripData(updatedTripData);
    
    // Tarih seçim sayfasına geç
    console.log('➡️ select-date sayfasına yönlendiriliyor...');
    router.push('/create-trip/select-date');
  };


  return (
    <View
      style={{
        padding: 25,
        paddingTop: 75,
        backgroundColor: Colors.WHITE,
        height: '100%',
      }}
    >
      <View style={{ position: 'relative' }}>
        <TextInput
          placeholder="Yer ara..."
          value={searchText}
          onChangeText={handleSearchChange}
          style={{
            padding: 15,
            borderWidth: 1,
            borderRadius: 10,
            borderColor: Colors.GRAY,
            fontSize: 16,
            backgroundColor: '#FFFFFF',
          }}
        />

        {loading && (
          <View style={{ position: 'absolute', right: 15, top: 15 }}>
            <ActivityIndicator size="small" color={Colors.PRIMARY} />
          </View>
        )}
      </View>

      {/* 🔹 Autocomplete Sonuçları */}
      {predictions.length > 0 && (
        <View style={{ marginTop: 10, maxHeight: 300 }}>
          <FlatList
            data={predictions}
            keyExtractor={(item) => item.place_id}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => selectPlace(item)}
                style={{
                  padding: 15,
                  borderBottomWidth: 1,
                  borderBottomColor: Colors.GRAY,
                  backgroundColor: '#FFFFFF',
                }}
              >
                <Text style={{ fontSize: 16, color: Colors.PRIMARY, fontFamily: 'outfit-medium' }}>
                  {item.structured_formatting?.main_text || item.description}
                </Text>
                {item.structured_formatting?.secondary_text && (
                  <Text style={{ fontSize: 13, color: Colors.GRAY, marginTop: 4, fontFamily: 'outfit' }}>
                    {item.structured_formatting.secondary_text}
                  </Text>
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* 🔹 Seçilen yerin detay bilgisi */}
      {selectedPlace && (
        <View
          style={{
            marginTop: 20,
            borderRadius: 16,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: Colors.GRAY,
          }}
        >
          <View
            style={{
              width: '100%',
              height: 220,
              backgroundColor: Colors.PRIMARY,
              justifyContent: 'flex-end',
            }}
          >
            <View
              style={{
                padding: 15,
                backgroundColor: 'rgba(0,0,0,0.4)',
              }}
            >
              <Text
                style={{
                  fontSize: 20,
                  fontFamily: 'outfit-bold',
                  color: Colors.WHITE,
                }}
              >
                {selectedPlace.name}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: Colors.WHITE,
                  marginTop: 4,
                }}
                numberOfLines={2}
              >
                {selectedPlace.address}
              </Text>
            </View>
          </View>

          <View style={{ padding: 16, backgroundColor: '#FAFAFA', gap: 12 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ fontFamily: 'outfit', color: Colors.GRAY }}>
                OpenStreetMap
              </Text>
            </View>

            {!!selectedPlace.url && (
              <TouchableOpacity
                onPress={() => Linking.openURL(selectedPlace.url)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Ionicons name="navigate-circle" size={20} color={Colors.PRIMARY} />
                <Text
                  style={{
                    fontFamily: 'outfit-medium',
                    color: Colors.PRIMARY,
                    textDecorationLine: 'underline',
                  }}
                >
                  View in OpenStreetMap
                </Text>
              </TouchableOpacity>
            )}

            {/* Continue Button */}
            <TouchableOpacity
              style={{
                marginTop: 10,
                padding: 15,
                backgroundColor: Colors.PRIMARY,
                borderRadius: 15,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={handlePlaceSelection}
            >
              <Text
                style={{
                  color: Colors.WHITE,
                  fontSize: 16,
                  fontFamily: 'outfit-medium',
                  marginRight: 10,
                }}
              >
                Continue
              </Text>
              <Ionicons name="arrow-forward" size={18} color={Colors.WHITE} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}