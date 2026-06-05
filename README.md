docker-compose up -d --build   
docker-compose exec back node src/scripts/seed-admin.js   
docker-compose exec back node src/scripts/seed-movies.js   




docker-compose exec db psql -U user -d cinelog -c "SELECT COUNT(*) FROM movies; SELECT COUNT(*) FROM users;"                                      
                                                           
                                    