import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ImageBackground,
  Linking,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors } from '../../constants/Colors';

const defaultPlaces = [
  {
    id: 'paris',
    title: 'Paris, France',
    description: 'City of Lights • Eiffel Tower • Louvre Museum',
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=60',
  },
  {
    id: 'nyc',
    title: 'New York City, USA',
    description: 'Times Square • Central Park • Broadway',
    image: 'https://images.unsplash.com/photo-1505764706515-aa95265c5abc?auto=format&fit=crop&w=900&q=60',
  },
  {
    id: 'istanbul',
    title: 'Istanbul, Türkiye',
    description: 'Bosporus • Hagia Sophia • Grand Bazaar',
    image: 'https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=900&q=60',
  },
];

const buildMapsUrl = (place) => {
  if (place.coordinates) {
    const { lat, lon } = place.coordinates;
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}&zoom=15`;
  }
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(place.title)}`;
};

export default function Discover() {
  const navigation = useNavigation();
  const [searchText, setSearchText] = useState('');
  const [places, setPlaces] = useState(defaultPlaces);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const showDefaultIfEmpty = () => {
    setPlaces(defaultPlaces);
    setLoading(false);
  };

  const fetchPlaces = async (text) => {
    setLoading(true);
    try {
      // OpenStreetMap Nominatim API kullanarak yer arama
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          text,
        )}&format=json&limit=10&addressdetails=1&extratags=1&namedetails=1`,
        {
          headers: {
            'User-Agent': 'YolArkadasim/1.0', // Nominatim için gerekli
          },
        },
      );
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map((place, index) => {
          // OpenStreetMap'ten görsel almak için Wikimedia Commons veya Unsplash kullanıyoruz
          const imageUrl = `https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=60`;
          
          return {
            id: place.place_id || place.osm_id || `place-${index}`,
            placeId: place.place_id || place.osm_id,
            title: place.display_name?.split(',')[0] || place.name || 'Unknown Place',
            description: place.display_name || place.address?.road || 'Tap to open in Maps',
            coordinates: {
              lat: parseFloat(place.lat),
              lon: parseFloat(place.lon),
            },
            image: imageUrl,
          };
        });
        setPlaces(mapped);
      } else {
        showDefaultIfEmpty();
      }
    } catch (error) {
      console.log('Discover search failed', error);
      showDefaultIfEmpty();
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    const trimmed = searchText.trim();
    if (!trimmed) {
      showDefaultIfEmpty();
      return;
    }
    fetchPlaces(trimmed);
  };

  const renderTripCard = ({ item }) => (
    <TouchableOpacity
      style={{
        backgroundColor: Colors.WHITE,
        borderRadius: 20,
        marginBottom: 20,
        overflow: 'hidden',
        elevation: 2,
      }}
      onPress={() => Linking.openURL(buildMapsUrl(item))}
    >
      <ImageBackground
        source={{ uri: item.image }}
        style={{ height: 190, justifyContent: 'flex-end' }}
      >
        <View
          style={{
            padding: 14,
            backgroundColor: 'rgba(0,0,0,0.35)',
          }}
        >
          <Text style={{ fontFamily: 'outfit-bold', fontSize: 18, color: Colors.WHITE }}>
            {item.title}
          </Text>
          {item.rating && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Ionicons name="star" size={16} color="#F6B100" />
              <Text style={{ color: Colors.WHITE, marginLeft: 6 }}>{item.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>
      </ImageBackground>
      <View style={{ padding: 16 }}>
        <Text style={{ fontFamily: 'outfit', color: Colors.GRAY }}>{item.description}</Text>
        <Text
          style={{
            fontFamily: 'outfit-medium',
            color: Colors.PRIMARY,
            marginTop: 10,
          }}
        >
          View on OpenStreetMap →
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#F5F7FB', paddingHorizontal: 25, paddingTop: 60 }}>
      <Text style={{ fontFamily: 'outfit-bold', fontSize: 32, color: Colors.PRIMARY }}>
        Discover
      </Text>
      <Text style={{ fontFamily: 'outfit', color: Colors.GRAY, marginTop: 6, marginBottom: 20 }}>
        Inspiration from everywhere — try “Istanbul”, “Tokyo”, “Bali”...
      </Text>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: Colors.WHITE,
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 12,
          marginBottom: 20,
          borderWidth: 1,
          borderColor: '#E5E7EB',
        }}
      >
        <TextInput
          placeholder="Search destinations worldwide"
          placeholderTextColor={Colors.GRAY}
          value={searchText}
          onChangeText={setSearchText}
          onSubmitEditing={handleSearch}
          style={{ flex: 1, fontFamily: 'outfit' }}
        />
        <TouchableOpacity onPress={handleSearch}>
          {loading ? (
            <ActivityIndicator color={Colors.PRIMARY} />
          ) : (
            <Ionicons name="search" size={22} color={Colors.PRIMARY} />
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={places}
        keyExtractor={(item) => item.id}
        renderItem={renderTripCard}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      />
    </View>
  );
}