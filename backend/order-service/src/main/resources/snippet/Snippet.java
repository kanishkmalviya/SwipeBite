
	spring.application.name=order-service
	server.port=8085
	
	eureka.client.service-url.defaultZone=http://localhost:8761/eureka/
	
	spring.datasource.url=jdbc:mysql://localhost:3306/swipebite_order
	spring.datasource.username=root
	spring.datasource.password=root
	spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
	
	spring.jpa.hibernate.ddl-auto=update
	spring.jpa.show-sql=true
	
	spring.kafka.bootstrap-servers=localhost:9092
	spring.kafka.producer.key-serializer=org.apache.kafka.common.serialization.StringSerializer
	spring.kafka.producer.value-serializer=org.apache.kafka.common.serialization.StringSerializer
	
	spring.kafka.consumer.group-id=order-service-group
	spring.kafka.consumer.key-deserializer=org.apache.kafka.common.serialization.StringDeserializer
	spring.kafka.consumer.value-deserializer=org.apache.kafka.common.serialization.StringDeserializer
	
	food-catalog-service.url=http://localhost:8083
	
	spring.cloud.openfeign.client.config.food-catalog-service.connectTimeout=3000
	spring.cloud.openfeign.client.config.food-catalog-service.readTimeout=5000
	
}

