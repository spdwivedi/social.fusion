# Database: social_fusion
# Mongo URI: mongodb://root:hCsMXpN0AtSuKzllBAwYqZxUMBus6fiasx3J3gU5GDMWeZTWienwUqos4cnWWcIn@140.245.20.113:27017/social_fusion?authSource=admin&directConnection=true

## Schema Specifications

1. Users Collection:
   - `_id`: ObjectId
   - `username`: String (Unique)
   - `email`: String (Unique)
   - `passwordHash`: String
   - `status`: String ("online" | "offline")
   - `lastSeen`: Date
   - `currentLocation`: Point Schema { type: "Point", coordinates: [lng, lat] }
   - `locationUpdateMode`: String ("5min" | "5sec" | "off")

2. Messages Collection (Chat):
   - `senderId`: Ref(User)
   - `recipientId`: Ref(User) / `groupId`: Ref(Group)
   - `content`: String
   - `status`: String ("sent" | "delivered" | "read")
   - `timestamp`: Date

3. Snaps Collection (Snapchat):
   - `senderId`: Ref(User)
   - `recipientId`: Ref(User)
   - `mediaUrl`: String
   - `viewed`: Boolean
   - `expiresAt`: Date

4. Posts Collection (Facebook/Twitter Feed):
   - `authorId`: Ref(User)
   - `content`: String
   - `mediaUrls`: Array[String]
   - `likes`: Array[Ref(User)]
   - `comments`: Array[{ userId, text, createdAt }]
   - `createdAt`: Date